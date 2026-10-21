"""
SafePaws AI — Dataset Sanity & Integrity Validator
Validates dataset manifest, checks file readability, verifies corrupt image bytes,
and prints class distribution and balance metrics.
"""

import os
import csv
from pathlib import Path
from collections import Counter
from PIL import Image

from .config import BREED_CLASSES, AGE_CLASSES, COAT_CLASSES


def validate_dataset(manifest_csv_path: str, dataset_root_dir: str) -> bool:
    """
    Validates that all images in manifest exist, can be parsed by PIL without corruption,
    and have valid labels within allowed categories.
    """
    if not os.path.exists(manifest_csv_path):
        print(f"❌ Manifest file not found: {manifest_csv_path}")
        return False

    root_path = Path(dataset_root_dir)
    breed_counts = Counter()
    age_counts = Counter()
    coat_counts = Counter()
    split_counts = Counter()

    errors = []
    total_rows = 0

    with open(manifest_csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for idx, row in enumerate(reader, start=1):
            total_rows += 1
            rel_path = row.get("image_path", "")
            full_path = root_path / rel_path

            if not full_path.exists():
                errors.append(f"Row {idx}: Image missing at '{full_path}'")
                continue

            # Verify image readability
            try:
                with Image.open(full_path) as img:
                    img.verify()
                # Reopen to check dimensions
                with Image.open(full_path) as img:
                    w, h = img.size
                    if w < 32 or h < 32:
                        errors.append(f"Row {idx}: Image dimensions ({w}x{h}) too small.")
            except Exception as e:
                errors.append(f"Row {idx}: Corrupt image stream '{rel_path}': {e}")
                continue

            # Verify label categories
            breed = row.get("breed_label", "")
            age = row.get("age_label", "")
            coat = row.get("coat_label", "")
            split = row.get("split", "")

            if breed not in BREED_CLASSES:
                errors.append(f"Row {idx}: Unknown breed class '{breed}'")
            if age not in AGE_CLASSES:
                errors.append(f"Row {idx}: Unknown age class '{age}'")
            if coat not in COAT_CLASSES:
                errors.append(f"Row {idx}: Unknown coat class '{coat}'")

            breed_counts[breed] += 1
            age_counts[age] += 1
            coat_counts[coat] += 1
            split_counts[split] += 1

    print("\n📊 --- Dataset Validation Report ---")
    print(f"Total Images Validated: {total_rows}")
    print(f"Splits: {dict(split_counts)}")
    print(f"Breed Distribution: {dict(breed_counts)}")
    print(f"Age Group Distribution: {dict(age_counts)}")
    print(f"Coat Colour Distribution: {dict(coat_counts)}")

    if errors:
        print(f"\n❌ Encountered {len(errors)} issues (first 5 shown):")
        for err in errors[:5]:
            print(f"  • {err}")
        return False

    print("\n✅ Dataset integrity check passed successfully! 0 errors found.\n")
    return True


if __name__ == "__main__":
    import sys
    csv_file = sys.argv[1] if len(sys.argv) > 1 else "data/manifest.csv"
    root_dir = sys.argv[2] if len(sys.argv) > 2 else "data/raw"
    validate_dataset(csv_file, root_dir)
