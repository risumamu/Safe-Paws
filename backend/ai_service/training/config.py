"""
SafePaws AI — Training Configuration & Label Schemas
Defines canonical classes, input transforms, hyperparameters, and confidence thresholds.
"""

from typing import List, Dict

# Image preprocessing parameters matching PyTorch torchvision pre-trained models
IMAGE_SIZE: int = 224
IMAGENET_MEAN: List[float] = [0.485, 0.456, 0.406]
IMAGENET_STD: List[float] = [0.229, 0.224, 0.225]

# Confidence threshold below which a prediction is flagged as uncertain
CONFIDENCE_THRESHOLD: float = 0.65

# 1. Breed / Type Categories
BREED_CLASSES: List[str] = [
    "Indian Pariah-type",
    "Recognised breed",
    "Mixed breed / other",
    "Uncertain",
]

# 2. Visual Age Group Categories
AGE_CLASSES: List[str] = [
    "Puppy",
    "Adolescent",
    "Adult",
    "Senior",
    "Uncertain",
]

# 3. Dominant Coat Colour Categories
COAT_CLASSES: List[str] = [
    "Black",
    "White",
    "Brown",
    "Tan",
    "Golden",
    "Grey",
    "Mixed / multicolour",
    "Other / uncertain",
]

# Oxford-IIIT Pet dog breeds mapping helper (subclasses mapped to broad category)
OXFORD_PET_DOG_BREEDS = [
    "american_bulldog", "american_pit_bull_terrier", "basset_hound", "beagle",
    "boxer", "chihuahua", "english_cocker_spaniel", "english_setter",
    "german_shorthaired", "great_pyrenees", "havanese", "japanese_chin",
    "keeshond", "leonberger", "miniature_pinscher", "newfoundland",
    "pomeranian", "pug", "saint_bernard", "samoyed", "scottish_terrier",
    "shiba_inu", "staffordshire_bull_terrier", "wheaten_terrier", "yorkshire_terrier"
]

# Training Hyperparameters
DEFAULT_HYPERPARAMS: Dict[str, any] = {
    "architecture": "mobilenet_v3_small",
    "batch_size": 32,
    "learning_rate": 1e-4,
    "num_epochs": 20,
    "weight_decay": 1e-2,
    "dropout_rate": 0.2,
    "seed": 42,
}
