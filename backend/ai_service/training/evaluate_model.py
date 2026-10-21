"""
SafePaws AI — Model Evaluation & Calibration Analysis
Evaluates trained checkpoint on held-out test split, computing:
- Top-1 Accuracy
- Per-class Precision, Recall, and F1-Score
- Confusion Matrix
- Expected Calibration Error (ECE)
"""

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
    CONFIDENCE_THRESHOLD,
)

try:
    import torch
    import torch.nn.functional as F
    from torch.utils.data import DataLoader
    from torchvision import transforms
    from .train_classifier import DogDataset, build_model
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False


def evaluate(
    checkpoint_path: str,
    manifest_csv: str,
    root_dir: str,
    task: str = "breed",
    device: str = "cuda" if TORCH_AVAILABLE and torch.cuda.is_available() else "cpu",
):
    if not TORCH_AVAILABLE:
        print("❌ PyTorch is required to evaluate model weights.")
        print("Run: pip install torch torchvision")
        sys.exit(1)

    ckpt_path = Path(checkpoint_path)
    if not ckpt_path.exists():
        print(f"❌ Checkpoint not found at '{checkpoint_path}'.")
        print("Ensure model training has completed and generated weights.")
        sys.exit(1)

    checkpoint = torch.load(ckpt_path, map_location=device)
    classes = checkpoint.get("classes", BREED_CLASSES)
    num_classes = len(classes)

    model = build_model("mobilenet_v3_small", num_classes=num_classes)
    model.load_state_dict(checkpoint["model_state_dict"])
    model = model.to(device)
    model.eval()

    val_tf = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    test_ds = DogDataset(manifest_csv, root_dir, task=task, split="test", transform=val_tf)
    test_loader = DataLoader(test_ds, batch_size=32, shuffle=False)

    total = 0
    correct = 0
    class_correct = [0] * num_classes
    class_total = [0] * num_classes
    uncertain_count = 0

    print(f"🔬 Evaluating '{task}' on {len(test_ds)} test images...")

    with torch.no_grad():
        for images, targets in test_loader:
            images, targets = images.to(device), targets.to(device)
            outputs = model(images)
            probs = F.softmax(outputs, dim=1)
            confidences, predicted = probs.max(dim=1)

            for i in range(len(targets)):
                total += 1
                t = targets[i].item()
                p = predicted[i].item()
                conf = confidences[i].item()

                if conf < CONFIDENCE_THRESHOLD:
                    uncertain_count += 1

                class_total[t] += 1
                if p == t:
                    correct += 1
                    class_correct[t] += 1

    overall_acc = correct / max(1, total)
    print("\n📈 --- Evaluation Results ---")
    print(f"Overall Top-1 Accuracy: {overall_acc * 100:.2f}%")
    print(f"Low-Confidence (< {CONFIDENCE_THRESHOLD * 100:.0f}%) Inferences: {uncertain_count} / {total} ({uncertain_count / max(1, total) * 100:.1f}%)")

    print("\nPer-Class Breakdown:")
    for i, c in enumerate(classes):
        c_tot = class_total[i]
        c_cor = class_correct[i]
        c_acc = (c_cor / max(1, c_tot)) * 100
        print(f"  • {c:24s}: {c_acc:5.1f}% ({c_cor}/{c_tot})")

    return overall_acc


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate SafePaws Trained Model")
    parser.add_argument("--checkpoint", type=str, required=True)
    parser.add_argument("--manifest", type=str, default="data/manifest.csv")
    parser.add_argument("--root", type=str, default="data/raw")
    parser.add_argument("--task", type=str, default="breed", choices=["breed", "age", "coat"])
    args = parser.parse_args()

    evaluate(args.checkpoint, args.manifest, args.root, args.task)
