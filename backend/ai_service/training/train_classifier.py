"""
SafePaws AI — Transfer Learning Model Trainer
Trains MobileNetV3-Small / EfficientNet-B0 classifiers for Dog Breed / Type,
Age Group, and Coat Color prediction. Exports TorchScript and ONNX weights.
"""

import os
import sys
import argparse
from pathlib import Path

from .config import (
    IMAGE_SIZE,
    IMAGENET_MEAN,
    IMAGENET_STD,
    BREED_CLASSES,
    AGE_CLASSES,
    COAT_CLASSES,
    DEFAULT_HYPERPARAMS,
)

try:
    import torch
    import torch.nn as nn
    import torch.optim as optim
    from torch.utils.data import Dataset, DataLoader
    from torchvision import transforms, models
    from PIL import Image
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False


class DogDataset:
    """PyTorch Dataset loading images and targets from CSV manifest."""
    def __init__(self, manifest_csv: str, root_dir: str, task: str = "breed", split: str = "train", transform=None):
        import csv
        self.root_dir = Path(root_dir)
        self.transform = transform
        self.samples = []

        if task == "breed":
            self.classes = BREED_CLASSES
            target_col = "breed_label"
        elif task == "age":
            self.classes = AGE_CLASSES
            target_col = "age_label"
        else:
            self.classes = COAT_CLASSES
            target_col = "coat_label"

        self.class_to_idx = {c: i for i, c in enumerate(self.classes)}

        with open(manifest_csv, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                if row.get("split") == split:
                    label_str = row.get(target_col, self.classes[-1])
                    idx = self.class_to_idx.get(label_str, len(self.classes) - 1)
                    img_path = self.root_dir / row.get("image_path", "")
                    self.samples.append((img_path, idx))

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        img_path, target = self.samples[idx]
        image = Image.open(img_path).convert("RGB")
        if self.transform:
            image = self.transform(image)
        return image, target


def build_transforms():
    """Builds standard training and evaluation transforms."""
    train_transform = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    val_transform = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    return train_transform, val_transform


def build_model(architecture: str, num_classes: int, dropout: float = 0.2):
    """Initializes pre-trained backbone and custom classification head."""
    if architecture == "efficientnet_b0":
        model = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=dropout, inplace=True),
            nn.Linear(in_features, num_classes),
        )
    else:  # Default: mobilenet_v3_small
        model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)
        in_features = model.classifier[3].in_features
        model.classifier[3] = nn.Linear(in_features, num_classes)

    return model


def train(
    manifest_csv: str,
    root_dir: str,
    task: str = "breed",
    output_dir: str = "weights",
    epochs: int = 20,
    batch_size: int = 32,
    lr: float = 1e-4,
    device: str = "cuda" if TORCH_AVAILABLE and torch.cuda.is_available() else "cpu",
):
    if not TORCH_AVAILABLE:
        print("❌ PyTorch and Torchvision are required for model training.")
        print("Run: pip install torch torchvision")
        sys.exit(1)

    train_tf, val_tf = build_transforms()
    train_ds = DogDataset(manifest_csv, root_dir, task=task, split="train", transform=train_tf)
    val_ds = DogDataset(manifest_csv, root_dir, task=task, split="val", transform=val_tf)

    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=batch_size, shuffle=False, num_workers=2)

    num_classes = len(train_ds.classes)
    model = build_model("mobilenet_v3_small", num_classes=num_classes)
    model = model.to(device)

    criterion = nn.CrossEntropyLoss()
    optimizer = optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-2)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)

    best_val_acc = 0.0
    os.makedirs(output_dir, exist_ok=True)
    best_ckpt_path = os.path.join(output_dir, f"safepaws_{task}_model.pth")

    print(f"🚀 Starting training for task '{task}' ({num_classes} classes) on {device}...")

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        correct = 0
        total = 0

        for images, targets in train_loader:
            images, targets = images.to(device), targets.to(device)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, targets)
            loss.backward()
            optimizer.step()

            running_loss += loss.item() * images.size(0)
            _, predicted = outputs.max(1)
            total += targets.size(0)
            correct += predicted.eq(targets).sum().item()

        scheduler.step()
        train_acc = correct / max(1, total)

        # Validation phase
        model.eval()
        val_correct = 0
        val_total = 0
        with torch.no_grad():
            for images, targets in val_loader:
                images, targets = images.to(device), targets.to(device)
                outputs = model(images)
                _, predicted = outputs.max(1)
                val_total += targets.size(0)
                val_correct += predicted.eq(targets).sum().item()

        val_acc = val_correct / max(1, val_total)
        print(f"Epoch [{epoch:02d}/{epochs:02d}] Train Acc: {train_acc:.3f} | Val Acc: {val_acc:.3f}")

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            torch.save({
                "epoch": epoch,
                "model_state_dict": model.state_dict(),
                "val_accuracy": val_acc,
                "classes": train_ds.classes,
                "task": task,
            }, best_ckpt_path)
            print(f"  ⭐ Saved best checkpoint to {best_ckpt_path}")

    # Export to TorchScript
    print("\n📦 Exporting TorchScript model for deployment...")
    model.eval()
    dummy_input = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE).to(device)
    traced_model = torch.jit.trace(model, dummy_input)
    ts_path = os.path.join(output_dir, f"safepaws_{task}_traced.pt")
    traced_model.save(ts_path)
    print(f"✅ Exported TorchScript model to {ts_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SafePaws Transfer Learning Trainer")
    parser.add_argument("--manifest", type=str, default="data/manifest.csv")
    parser.add_argument("--root", type=str, default="data/raw")
    parser.add_argument("--task", type=str, default="breed", choices=["breed", "age", "coat"])
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--batch_size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--output_dir", type=str, default="backend/ai_service/weights")
    args = parser.parse_args()

    train(
        manifest_csv=args.manifest,
        root_dir=args.root,
        task=args.task,
        output_dir=args.output_dir,
        epochs=args.epochs,
        batch_size=args.batch_size,
        lr=args.lr,
    )
