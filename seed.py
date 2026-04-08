from sqlmodel import Session

from models import Product, engine, create_db


SEED_PRODUCTS = [
    Product(name="Basketball",        category="Basketball", sku="BB-001", price=29.99,  quantity=50,  description="Official size indoor/outdoor basketball"),
    Product(name="Baseball Bat",      category="Baseball",   sku="BSB-001", price=49.99, quantity=30,  description="Aluminum alloy baseball bat, 32 inch"),
    Product(name="Hockey Mask",       category="Hockey",     sku="HK-001", price=34.99,  quantity=25,  description="Certified protective goalie mask"),
    Product(name="Soccer Ball",       category="Soccer",     sku="SOC-001", price=24.99, quantity=60,  description="Size 5 match soccer ball"),
    Product(name="Tennis Racket",     category="Tennis",     sku="TEN-001", price=59.99, quantity=20,  description="Graphite frame tennis racket"),
    Product(name="Football",          category="Football",   sku="FB-001",  price=27.99, quantity=40,  description="Official NFL-size football"),
    Product(name="Hockey Stick",      category="Hockey",     sku="HK-002",  price=44.99, quantity=35,  description="Composite ice hockey stick, senior flex"),
    Product(name="Baseball Glove",    category="Baseball",   sku="BSB-002", price=64.99, quantity=18,  description="Leather outfield glove, 12.5 inch"),
    Product(name="Volleyball",        category="Volleyball", sku="VB-001",  price=22.99, quantity=45,  description="Indoor competition volleyball"),
    Product(name="Lacrosse Stick",    category="Lacrosse",   sku="LAX-001", price=39.99, quantity=15,  description="Beginner complete lacrosse stick"),
    Product(name="Hockey Puck",       category="Hockey",     sku="HK-003",  price=4.99,  quantity=200, description="Regulation 6 oz rubber puck"),
    Product(name="Batting Helmet",    category="Baseball",   sku="BSB-003", price=29.99, quantity=22,  description="NOCSAE certified batting helmet"),
    Product(name="Basketball Hoop",   category="Basketball", sku="BB-002",  price=149.99,quantity=10,  description="Portable adjustable basketball hoop, 8-10 ft"),
    Product(name="Tennis Balls (3-pack)", category="Tennis", sku="TEN-002", price=6.99,  quantity=100, description="Pressurized felt tennis balls"),
    Product(name="Shin Guards",       category="Soccer",     sku="SOC-002", price=14.99, quantity=55,  description="Lightweight slip-in shin guards, adult"),
]


def seed_db():
    with Session(engine) as session:
        for product in SEED_PRODUCTS:
            session.add(product)
        session.commit()
    print(f"Seeded {len(SEED_PRODUCTS)} products.")


if __name__ == "__main__":
    create_db()
    seed_db()
