"""
SafePaws AI — Dataset Manifest & Splitting Utility
Builds CSV manifests, detects duplicate images via hashing, and partitions
train/val/test splits grouped by individual dog identity to prevent data leakage.
"""

import os
import csv
import hashlib
from pathlib import Path
from typing import List, Dict, Set
import random

from .config import BREED_CLASSES, AGE_CLASSES, COAT_CLASSES


def compute_file_hash(filepath: str) -> str:
    """Computes MD5 hash for duplicate image detection."""
    hasher = hashlib.md5()
    with open(filepath, "rb") as f:
        while chunk := f.read(8192):
            hasher.update(chunk)
    return hasher.hexdigest()


def generate_manifest(
    dataset_dir: str,
    output_csv_path: str,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    test_ratio: float = 0.15,
    seed: int = 42,
) -> Dict[str, int]:
    """
    Scans dataset_dir for images, identifies duplicates, assigns train/val/test splits,
    and outputs a structured CSV manifest.
    """
    assert abs((train_ratio + val_ratio + test_ratio) - 1.0) < 1e-4, "Ratios must sum to 1.0"
    random.seed(seed)

    dataset_path = Path(dataset_dir)
    image_extensions = {".jpg", ".jpeg", ".png", ".webp"}

    records: List[Dict[str, str]] = []
    seen_hashes: Set[str] = set()
    duplicate_count = 0

    # Group dog photos by directory name or dog ID to avoid cross-split leakage
    dog_groups: Dict[str, List[Path]] = {}

    for path in dataset_path.rglob("*"):
        if path.suffix.lower() in image_extensions:
            dog_id = path.parent.name  # Use folder name as individual dog identifier
            dog_groups.setdefault(dog_id, []).append(path)

    # Split by dog identity
    all_dogs = list(dog_groups.keys())
    random.shuffle(all_dogs)

    n_total = len(all_dogs)
    n_train = int(n_total * train_ratio)
    n_val = int(n_total * val_ratio)

    train_dogs = set(all_dogs[:n_train])
    val_dogs = set(all_dogs[n_train : n_train + n_val])
    test_dogs = set(all_dogs[n_train + n_val :])

    stats = {"train": 0, "val": 0, "test": 0, "duplicates_skipped": 0}

    for dog_id, paths in dog_groups.items():
        if dog_id in train_dogs:
            split = "train"
        elif dog_id in val_dogs:
            split = "val"
        else:
            split = "test"

        for p in paths:
            f_hash = compute_file_hash(str(p))
            if f_hash in seen_hashes:
                duplicate_count += 1
                continue
            seen_hashes.add(f_hash)

            # Default or inferred annotations
            records.append({
                "image_path": str(p.relative_to(dataset_path)),
                "image_hash": f_hash,
                "dog_id": dog_id,
                "breed_label": "Indian Pariah-type" if "pariah" in dog_id.lower() or "indie" in dog_id.lower() else "Mixed breed / other",
                "age_label": "Adult",
                "coat_label": "Brown",
                "split": split,
            })
            stats[split] += 1

    stats["duplicates_skipped"] = duplicate_count

    # Write CSV
    os.makedirs(os.path.dirname(os.path.abspath(output_csv_path)), exist_ok=True)
    with open(output_csv_path, "w", newline="", encoding="utf-8") as f:
        fieldnames = ["image_path", "image_hash", "dog_id", "breed_label", "age_label", "coat_label", "split"]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    return stats


if __name__ == "__main__":
    import sys
    data_dir = sys.argv[1] if len(sys.argv) > 1 else "data/raw"
    out_csv = sys.argv[2] if len(sys.argv) > 2 else "data/manifest.csv"
    res = generate_manifest(data_dir, out_csv)
    print(f"Manifest written to {out_csv}: {res}")
