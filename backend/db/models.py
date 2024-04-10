from typing import List
from typing import Optional
import enum
from uuid import UUID, uuid4
from sqlalchemy import Integer, Boolean, String, DateTime, ForeignKey, Double, Date, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, DeclarativeBase, Query
from db import engine
import datetime
from dataclasses import dataclass

def create_tables():
    Base.metadata.create_all(bind=engine)

class Base(DeclarativeBase):
    pass

class Role(str, enum.Enum):
    CUSTOMER = "CUSTOMER"
    EMPLOYEE = "EMPLOYEE"
    MERCHANT = "MERCHANT"
    ADMIN = "ADMIN"
    MANAGER = "MANAGER"

class AccountType(str, enum.Enum):
    CHECKING = "CHECKING"
    SAVINGS = "SAVINGS"
    MERCHANT = "MERCHANT"

class TransactionStatus(str, enum.Enum):
    REVIEW = "REVIEW"
    SUCCESS = "SUCCESS"
    REJECT = "REJECT"

class TransactionType(str, enum.Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"
    TRANSFER = "TRANSFER"
    PAYMENT = "PAYMENT"


class OtpSource(str, enum.Enum):
    LOGIN = "LOGIN"
    TRANSACTION = "TRANSACTION"

class ReviewStatus(str, enum.Enum):
    NOT_INITIATED = "NOT_INITIATED"
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"

class AuthorizedType(str, enum.Enum):
    PROFILE = "PROFILE"
    TRANSACTION = "TRANSACTION"
    DELETE = "DELETE"

class IDType(str, enum.Enum):
    PASSPORT = "PASSPORT"
    SSN = "SSN"
    LICENSE = "LICENSE"


@dataclass
class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    email_id: Mapped[str] = mapped_column(String(100), unique=True)
    password_hash: Mapped[str] = mapped_column(String(500), unique=True)
    first_name: Mapped[str] = mapped_column(String(30))
    last_name: Mapped[str] = mapped_column(String(30))
    role: Mapped[Role]
    city: Mapped[str] = mapped_column(String(15))
    state: Mapped[str] = mapped_column(String(15))
    zip_code: Mapped[str] = mapped_column(String(5))
    address: Mapped[str] = mapped_column(String(150))
    pii_id: Mapped[str] = mapped_column(String(30))
    pii_type: Mapped[str] = mapped_column(String(30))
    mobile_no: Mapped[str] = mapped_column(String(12), unique=True)
    dob: Mapped[datetime.date] = mapped_column(Date)
    reset_token: Mapped[str] = mapped_column(String(30), nullable=True)
    expiration_time: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)

    def __repr__(self) -> str:
        return f"User (id={self.id})"

    def serialize(self):
        return {
            "user_id": self.id,
            "email_id": self.email_id,
            "password_hash": self.password_hash,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "role": self.role,
            "city": self.city,
            "state": self.state,
            "zip_code": self.zip_code,
            "address": self.address,
            # avoid sending the following sensitve data to FE client
            # "pii_id": self.pii_id,
            # "pii_type": self.pii_type,
            "mobile_no": self.mobile_no,
            "dob": self.dob
        }

@dataclass
class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    type: Mapped[AccountType]
    balance: Mapped[float] = mapped_column(Double)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)
    #__table_args__ = (UniqueConstraint('user_id', 'type', name='user_id_type_unique_index'),)
    
    def __repr__(self) -> str:
        return f"Account (id={self.id}, balance={self.balance}, account_type={self.type})"

    def serialize(self):
        return {
            "account_id": self.id,
            "user_id": self.user_id,
            "account_type": self.type,
            "balance": self.balance,
        }

@dataclass
class Transaction(Base):
    __tablename__ = "transactions"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    from_acc: Mapped[UUID] = mapped_column(ForeignKey("accounts.id"))
    to_acc: Mapped[UUID] = mapped_column(ForeignKey("accounts.id"))
    type: Mapped[TransactionType]
    amount: Mapped[float] = mapped_column(Double)
    status: Mapped[TransactionStatus]
    reviewed_status: Mapped[ReviewStatus] = mapped_column(default=ReviewStatus.NOT_INITIATED)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)

    def __repr__(self) -> str:
        return f"Transaction (id={self.id}, from_acc={self.from_acc}, to_acc={self.to_acc}, amount={self.amount}, status={self.status}, type={self.type})"

    def serialize(self):
        return {
            "transaction_id": self.id,
            "from_user": self.from_user,
            "to_user": self.to_user,
            "amount": self.amount,
            "status": self.status,
        }

@dataclass
class OTP(Base):
    __tablename__ = "otps"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    otp: Mapped[str] = mapped_column(String(50))
    otp_source: Mapped[OtpSource]
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted: Mapped[bool] = mapped_column(Boolean, nullable=True)
    
    def __repr__(self) -> str:
        return f"OTP (id={self.id}, user_id={self.user_id}, otp={self.otp}, deleted={self.deleted})"


@dataclass
class Authorized(Base):
    __tablename__ = "authorized"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    review_id: Mapped[UUID]
    authorized_by: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    auth_type: Mapped[AuthorizedType]
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)
    
    def __repr__(self) -> str:
        return f"Review (id={self.id}, authorized_by={self.authorized_by}, review_id={self.review_id}, auth_typ={self.auth_type}, deleted={self.deleted_at})"

@dataclass
class CollectRequest(Base):
    __tablename__ = "collect_requests"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    merchant_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    customer_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    transaction_id: Mapped[UUID] = mapped_column(ForeignKey("transactions.id"))
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, nullable=True)
    
    def __repr__(self) -> str:
        return f"Review (id={self.id}, authorized_by={self.authorized_by}, review_id={self.review_id}, auth_typ={self.auth_type}, deleted={self.deleted_at})"