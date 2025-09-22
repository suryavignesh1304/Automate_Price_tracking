from fastapi import FastAPI, Depends, HTTPException, status, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
import requests
from bs4 import BeautifulSoup
import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import os
import logging
from typing import List, Optional
import pytz
import psycopg2
from psycopg2.extras import RealDictCursor

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# Database setup
DATABASE_CONFIG = {
    "dbname": "price_tracker",
    "user": "postgres",  # Replace with your PostgreSQL username
    "password": "admin",  # Replace with your PostgreSQL password
    "host": "localhost",
    "port": "5432"
}

def get_db():
    conn = psycopg2.connect(**DATABASE_CONFIG, cursor_factory=RealDictCursor)
    try:
        yield conn
    finally:
        conn.close()

# Pydantic Models
class UserCreate(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    class Config:
        from_attributes = True

class ProductCreate(BaseModel):
    product_name: str
    product_url: str
    desired_price: float

class ProductResponse(BaseModel):
    id: int
    user_id: int
    product_name: str
    product_url: str
    current_price: Optional[float]
    desired_price: float
    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    product_id: int
    message: str
    created_at: datetime
    read: bool
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: str
    password: str

# Security
SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Auth functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(pytz.UTC) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme), conn: psycopg2.extensions.connection = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    with conn.cursor() as cur:
        cur.execute("SELECT id, email FROM users WHERE email = %s", (email,))
        user = cur.fetchone()
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return UserResponse(**user)

# Scraping Service
def scrape_product(url: str) -> float:
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        "Accept-Language": "en-US,en;q=0.9",
        "DNT": "1",
        "Connection": "keep-alive",
    }

    try:
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, 'html.parser')

        price = None

        if "amazon" in url.lower():
            price_selectors = [".a-price-whole", ".a-offscreen", "#priceblock_dealprice", "#priceblock_ourprice"]
            for selector in price_selectors:
                price_element = soup.select_one(selector)
                if price_element:
                    price_text = price_element.get_text().strip()
                    price = float(re.sub(r'[^0-9.]', '', price_text))
                    break

        elif "flipkart" in url.lower():
            price_selectors = ["._30jeq3", ".Nx9bqj", "._1_WHN1", "._3I9_wc._27UcVY"]
            for selector in price_selectors:
                price_element = soup.select_one(selector)
                if price_element:
                    price_text = price_element.get_text().strip()
                    price = float(re.sub(r'[^0-9]', '', price_text))
                    break

        elif "ajio" in url.lower():
            price_element = soup.select_one(".prod-sp")
            if price_element:
                price_text = price_element.get_text()
                price = float(re.sub(r'[^0-9.]', '', price_text))

        return price if price else 0.0

    except Exception as e:
        logger.error(f"Scraping error for {url}: {e}")
        return 0.0

# Email Service
def send_email(to_email: str, subject: str, product_name: str, current_price: float, desired_price: float, product_url: str):
    try:
        html_content = f"""
        <html>
        <body>
            <h2>Price Drop Alert!</h2>
            <p>Great news! The price of <strong>{product_name}</strong> has dropped!</p>
            <p><strong>Current Price:</strong> ₹{current_price:,.2f}</p>
            <p><strong>Your Desired Price:</strong> ₹{desired_price:,.2f}</p>
            <p><a href="{product_url}">View Product</a></p>
        </body>
        </html>
        """

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = os.getenv("SMTP_USER", "noreply@pricetracker.com")
        msg["To"] = to_email

        text_content = f"""
Price Drop Alert!

Great news! The price of {product_name} has dropped to ₹{current_price:,.2f}, which is at or below your desired price of ₹{desired_price:,.2f}.

Product: {product_name}
Current Price: ₹{current_price:,.2f}
Desired Price: ₹{desired_price:,.2f}
Product URL: {product_url}
        """

        msg.attach(MIMEText(text_content, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        smtp_server = os.getenv("SMTP_SERVER")
        if smtp_server:
            with smtplib.SMTP(smtp_server, int(os.getenv("SMTP_PORT", 587))) as server:
                server.starttls()
                server.login(os.getenv("SMTP_USER"), os.getenv("SMTP_PASSWORD"))
                server.sendmail(msg["From"], [msg["To"]], msg.as_string())
            logger.info(f"Email sent to {to_email}")
        else:
            logger.info(f"Email would be sent to {to_email} (SMTP not configured)")

    except Exception as e:
        logger.error(f"Email sending error: {e}")

# Price Checker Service
def check_prices():
    logger.info("Starting price check")
    conn = psycopg2.connect(**DATABASE_CONFIG, cursor_factory=RealDictCursor)
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM products")
            products = cur.fetchall()
            logger.info(f"Found {len(products)} products")
            
            for product in products:
                logger.info(f"Checking price for: {product['product_name']}")
                current_price = scrape_product(product['product_url'])
                
                if current_price and current_price != product['current_price']:
                    logger.info(f"Price updated for {product['product_name']}: ₹{current_price}")
                    cur.execute(
                        "UPDATE products SET current_price = %s WHERE id = %s",
                        (current_price, product['id'])
                    )
                    conn.commit()
                    
                    if current_price <= product['desired_price']:
                        message = f"Price drop alert! {product['product_name']} is now ₹{current_price:,.2f}"
                        logger.info(f"Adding notification: {message}")
                        
                        cur.execute(
                            "INSERT INTO notifications (user_id, product_id, message) VALUES (%s, %s, %s) RETURNING id",
                            (product['user_id'], product['id'], message)
                        )
                        conn.commit()
                        
                        cur.execute("SELECT email FROM users WHERE id = %s", (product['user_id'],))
                        user = cur.fetchone()
                        if user:
                            send_email(
                                to_email=user['email'],
                                subject="Price Drop Alert",
                                product_name=product['product_name'],
                                current_price=current_price,
                                desired_price=product['desired_price'],
                                product_url=product['product_url']
                            )
    except Exception as e:
        logger.error(f"Price check error: {e}")
    finally:
        conn.close()
        logger.info("Price check completed")

def setup_price_checker():
    logger.info("Setting up price checker scheduler")
    scheduler = BackgroundScheduler(timezone=pytz.UTC)
    scheduler.add_job(check_prices, "interval", minutes=30)
    return scheduler

# FastAPI App with Lifespan
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting application")
    scheduler = setup_price_checker()
    scheduler.start()
    logger.info("Scheduler started")
    
    try:
        yield
    finally:
        scheduler.shutdown()
        logger.info("Scheduler shut down")

app = FastAPI(title="Price Tracker API", lifespan=lifespan)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth Routes
auth_router = APIRouter()

@auth_router.post("/register", response_model=UserResponse)
async def register(user: UserCreate, conn: psycopg2.extensions.connection = Depends(get_db)):
    try:
        logger.info(f"Registration attempt for email: {user.email}")
        with conn.cursor() as cur:
            cur.execute("SELECT id, email FROM users WHERE email = %s", (user.email,))
            db_user = cur.fetchone()
            if db_user:
                logger.warning(f"Email already registered: {user.email}")
                raise HTTPException(status_code=400, detail="Email already registered")
            
            hashed_password = get_password_hash(user.password)
            cur.execute(
                "INSERT INTO users (email, password) VALUES (%s, %s) RETURNING id, email",
                (user.email, hashed_password)
            )
            db_user = cur.fetchone()
            conn.commit()
            logger.info(f"User registered successfully: {user.email}")
            return UserResponse(**db_user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Registration error: {e}")
        raise HTTPException(status_code=500, detail="Registration failed")

@auth_router.post("/login")
async def login(request: LoginRequest, conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute("SELECT id, email, password FROM users WHERE email = %s", (request.email,))
        user = cur.fetchone()
        if not user or not verify_password(request.password, user['password']):
            raise HTTPException(status_code=400, detail="Incorrect email or password")
        
        access_token = create_access_token(data={"sub": user['email']})
        return {"access_token": access_token, "token_type": "bearer"}

@auth_router.get("/profile", response_model=UserResponse)
async def get_profile(current_user: UserResponse = Depends(get_current_user)):
    return current_user

# Products Routes
products_router = APIRouter()

@products_router.post("/", response_model=ProductResponse)
async def add_product(product: ProductCreate, current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    current_price = scrape_product(product.product_url)
    if not current_price:
        raise HTTPException(status_code=400, detail="Could not fetch product price")
    
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO products (user_id, product_name, product_url, current_price, desired_price)
            VALUES (%s, %s, %s, %s, %s) RETURNING id, user_id, product_name, product_url, current_price, desired_price
            """,
            (current_user.id, product.product_name, product.product_url, current_price, product.desired_price)
        )
        db_product = cur.fetchone()
        conn.commit()
        return ProductResponse(**db_product)

@products_router.get("/", response_model=List[ProductResponse])
async def list_products(current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute("SELECT id, user_id, product_name, product_url, current_price, desired_price FROM products WHERE user_id = %s", (current_user.id,))
        products = cur.fetchall()
        return [ProductResponse(**product) for product in products]

@products_router.put("/{product_id}", response_model=ProductResponse)
async def update_product(product_id: int, product: ProductCreate, current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE products SET product_name = %s, product_url = %s, desired_price = %s
            WHERE id = %s AND user_id = %s
            RETURNING id, user_id, product_name, product_url, current_price, desired_price
            """,
            (product.product_name, product.product_url, product.desired_price, product_id, current_user.id)
        )
        db_product = cur.fetchone()
        if not db_product:
            raise HTTPException(status_code=404, detail="Product not found")
        conn.commit()
        return ProductResponse(**db_product)

@products_router.delete("/{product_id}")
async def delete_product(product_id: int, current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute("DELETE FROM products WHERE id = %s AND user_id = %s", (product_id, current_user.id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Product not found")
        conn.commit()
        return {"message": "Product deleted"}

# Notifications Routes
notifications_router = APIRouter()

@notifications_router.get("/", response_model=List[NotificationResponse])
async def list_notifications(current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, user_id, product_id, message, created_at, read FROM notifications WHERE user_id = %s ORDER BY created_at DESC",
            (current_user.id,)
        )
        notifications = cur.fetchall()
        return [NotificationResponse(**notification) for notification in notifications]

@notifications_router.post("/{notification_id}/read")
async def mark_notification_read(notification_id: int, current_user: UserResponse = Depends(get_current_user), conn: psycopg2.extensions.connection = Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE notifications SET read = TRUE WHERE id = %s AND user_id = %s",
            (notification_id, current_user.id)
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Notification not found")
        conn.commit()
        return {"message": "Notification marked as read"}

# Manual price check endpoint
@app.post("/check-prices")
async def manual_price_check():
    check_prices()
    return {"message": "Price check completed"}

# Include routers
app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(products_router, prefix="/products", tags=["products"])
app.include_router(notifications_router, prefix="/notifications", tags=["notifications"])

@app.get("/")
def read_root():
    return {"message": "Price Tracker API", "status": "running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)