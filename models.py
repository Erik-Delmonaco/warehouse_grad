from typing import Optional

from sqlmodel import Field, SQLModel, create_engine

DATABASE_URL = "sqlite:///warehouse.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})


def create_db():
    SQLModel.metadata.create_all(engine)


class Product(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    category: str
    sku: str = Field(unique=True)
    price: float
    quantity: int = Field(default=0)
    description: Optional[str] = None


class ProductCreate(SQLModel):
    name: str
    category: str
    sku: str
    price: float
    quantity: int = 0
    description: Optional[str] = None


class ProductUpdate(SQLModel):
    name: Optional[str] = None
    category: Optional[str] = None
    sku: Optional[str] = None
    price: Optional[float] = None
    quantity: Optional[int] = None
    description: Optional[str] = None
