from pydantic import BaseModel, Field
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List

ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_BASE64_IMAGE_CHARS = 7_500_000  # ~5.5 MB binary image


class PredictionRequest(BaseModel):
    title: str = Field(..., description="News headline/title to analyze", min_length=5)
    text: Optional[str] = Field(default=None, description="Full article text (optional, improves accuracy)")
    
    title: str = Field(..., description="News headline/title to analyze", min_length=5, max_length=500)
    text: Optional[str] = Field(default=None, description="Full article text (optional, improves accuracy)", max_length=10000)

    @field_validator("title")
    @classmethod
    def strip_and_validate_title(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 5:
            raise ValueError("Headline must be at least 5 non-whitespace characters.")
        return cleaned

    class Config:
        json_schema_extra = {
            "example": {
                "title": "Scientists Discover New Treatment for Cancer",
                "text": "Researchers at Johns Hopkins University have announced a breakthrough in cancer treatment."
            }
        }


class ImagePredictionRequest(BaseModel):
    image: str = Field(..., description="Base64 encoded image data")
    mime_type: str = Field(default="image/jpeg", description="Image MIME type (image/jpeg, image/png)")
    
    image: str = Field(..., description="Base64 encoded image data", min_length=16, max_length=MAX_BASE64_IMAGE_CHARS)
    mime_type: str = Field(default="image/jpeg", description="Image MIME type (image/jpeg, image/png, image/webp)")

    @field_validator("mime_type")
    @classmethod
    def validate_mime_type(cls, v: str) -> str:
        normalized = v.strip().lower()
        if normalized not in ALLOWED_IMAGE_MIME_TYPES:
            raise ValueError("Unsupported image format. Allowed: image/jpeg, image/png, image/webp.")
        return "image/jpeg" if normalized == "image/jpg" else normalized

    class Config:
        json_schema_extra = {
            "example": {
                "image": "base64_encoded_image_data_here...",
                "mime_type": "image/jpeg"
            }
        }


class ImageExtractionResponse(BaseModel):
    title: str = Field(..., description="Extracted news title from image")
    text: str = Field(..., description="Extracted text content from image")
    source: Optional[str] = Field(default=None, description="News source if detected")
    date: Optional[str] = Field(default=None, description="Date if detected")
    extraction_success: bool = Field(..., description="Whether text extraction was successful")


class ReasoningDetails(BaseModel):
    summary: str = Field(..., description="Plain-language summary of the verdict")
    key_evidence: List[str] = Field(default_factory=list, description="Specific evidence or facts checked")
    red_flags: List[str] = Field(default_factory=list, description="Manipulation cues or contradictions detected")
    recommendation: str = Field(..., description="Actionable advice for the reader")


class PredictionResponse(BaseModel):
    text: str = Field(..., description="Original input text")
    prediction: str = Field(..., description="Predicted label (e.g., fake, real)")
    confidence: float = Field(..., description="Confidence score for the prediction", ge=0, le=1)
    probabilities: dict[str, float] = Field(..., description="Probabilities for all labels")
    is_fake: bool = Field(..., description="Whether the news is considered fake")
    classification_type: str = Field(default="binary", description="Type of classification (binary or multi-class)")
    

    # Prediction source tracking
    prediction_source: str | None = Field(default=None, description="Source of prediction (bert_model, gemini_ai, or bert_model+gemini_ai)")
    override_reason: str | None = Field(default=None, description="Reason if prediction was overridden by news sources")
    

    # Reasoning
    reasoning: str | None = Field(default=None, description="Explanation of why the article was classified as real or fake")
    
    reasoning_details: ReasoningDetails | None = Field(default=None, description="Structured breakdown of evidence, red flags, and reader advice")

    # News validation fields
    news_validation: dict | None = Field(default=None, description="News source validation results")
    news_insight: str | None = Field(default=None, description="Insight from news validation")
    verification_boost: float | None = Field(default=None, description="Confidence adjustment from news validation")
    

    class Config:
        json_schema_extra = {
            "example": {
                "text": "Breaking news: Scientists have discovered a new planet in our solar system.",
                "prediction": "fake",
                "confidence": 0.85,
                "probabilities": {
                    "real": 0.15,
                    "fake": 0.85
                },
                "is_fake": True,
                "classification_type": "binary",
                "news_validation": {
                    "verification_status": "not_found",
                    "total_articles_found": 0
                },
                "news_insight": "No news coverage found"
            }
        }
