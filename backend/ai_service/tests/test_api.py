import io
from PIL import Image
import pytest
from fastapi.testclient import TestClient

from backend.ai_service.main import app

client = TestClient(app)


def create_test_image(color=(160, 100, 50), size=(300, 300)) -> bytes:
    """Helper to generate an in-memory JPEG test image."""
    img = Image.new("RGB", size, color=color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["pipeline_ready"] is True
    assert "version" in data


def test_analyze_valid_dog_image():
    image_bytes = create_test_image(color=(139, 69, 19))  # Brown image
    response = client.post(
        "/analyze-dog-image",
        files={"file": ("test_dog.jpg", image_bytes, "image/jpeg")},
        data={"description": "Friendly adult street dog near corner.", "report_type": "stray_sighting"},
    )
    assert response.status_code == 200
    data = response.json()

    # Validate required structured fields per Section 7 of specification
    assert "breed" in data
    assert "age_group" in data
    assert "coat_colour" in data
    assert "visible_injury" in data
    assert "model_version" in data
    assert "image_quality" in data
    assert "disclaimer" in data
    assert "needs_review" in data

    # Check subfields
    assert 0.0 <= data["breed"]["confidence"] <= 1.0
    assert 0.0 <= data["age_group"]["confidence"] <= 1.0
    assert 0.0 <= data["coat_colour"]["confidence"] <= 1.0
    assert data["image_quality"]["is_acceptable"] is True


def test_injury_detection_flagging():
    image_bytes = create_test_image(color=(220, 20, 60))  # Crimson image
    response = client.post(
        "/analyze-dog-image",
        files={"file": ("injured_dog.jpg", image_bytes, "image/jpeg")},
        data={"description": "Dog has a bleeding wound on left leg.", "report_type": "injured_dog"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["visible_injury"]["label"] == "Needs manual review"
    assert data["needs_review"] is True


def test_unsupported_file_format():
    response = client.post(
        "/analyze-dog-image",
        files={"file": ("test.pdf", b"%PDF-1.4...", "application/pdf")},
    )
    assert response.status_code == 415


def test_empty_file_rejection():
    response = client.post(
        "/analyze-dog-image",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert response.status_code == 400
