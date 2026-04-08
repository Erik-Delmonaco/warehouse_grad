from fastapi import FastAPI, HTTPException, status
from fastapi.staticfiles import StaticFiles
from sqlmodel import Session, select

from models import Product, ProductCreate, ProductUpdate, create_db, engine

app = FastAPI()


@app.on_event("startup")
def on_startup():
	create_db()

@app.get("/inventory")
def get_inventory():
	with Session(engine) as session:
		inventory = session.exec(select(Product)).all()

	return inventory

@app.delete("/inventory")
def delete_item(id: int):
	with Session(engine) as session:
		product = session.get(Product, id)

		if product is None:
			raise HTTPException(status_code=404, detail="Inventory item not found")

		session.delete(product)
		session.commit()

	return {"deleted": True, "id": id}

@app.post("/inventory")
def create_item(item: ProductCreate):
	with Session(engine) as session:
		existing_product = session.exec(
			select(Product).where(Product.sku == item.sku)
		).first()

		if existing_product is not None:
			raise HTTPException(
				status_code=status.HTTP_409_CONFLICT,
				detail="An inventory item with that SKU already exists",
			)

		product = Product.model_validate(item)
		session.add(product)
		session.commit()
		session.refresh(product)

	return product

@app.put("/inventory/{id}")
def modify_item(id: int, item: ProductUpdate):
	with Session(engine) as session:
		product = session.get(Product, id)

		if product is None:
			raise HTTPException(status_code=404, detail="Inventory item not found")

		if item.sku is not None and item.sku != product.sku:
			existing_sku = session.exec(
				select(Product).where(Product.sku == item.sku)
			).first()

			if existing_sku is not None:
				raise HTTPException(
					status_code=status.HTTP_409_CONFLICT,
					detail="An inventory item with that SKU already exists",
				)

		if item.name is not None:
			product.name = item.name
		if item.category is not None:
			product.category = item.category
		if item.sku is not None:
			product.sku = item.sku
		if item.price is not None:
			product.price = item.price
		if item.quantity is not None:
			product.quantity = item.quantity
		if item.description is not None:
			product.description = item.description

		session.add(product)
		session.commit()
		session.refresh(product)

	return product

app.mount("/", StaticFiles(directory="static", html=True), name="static")