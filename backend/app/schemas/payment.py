from pydantic import BaseModel, Field


class CreateOrderRequest(BaseModel):
    course_id: int
    coupon_code: str | None = None


class CreateOrderResponse(BaseModel):
    order_id: str
    amount: int
    currency: str = "INR"
    key_id: str
    course_id: int
    course_slug: str
    course_title: str
    original_amount_inr: int
    discount_inr: int = 0
    final_amount_inr: int


class VerifyPaymentRequest(BaseModel):
    course_id: int
    razorpay_order_id: str = Field(min_length=3)
    razorpay_payment_id: str = Field(min_length=3)
    razorpay_signature: str = Field(min_length=10)


class VerifyPaymentResponse(BaseModel):
    success: bool
    course_slug: str
    message: str
