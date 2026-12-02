from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.analysis import router as analysis_router
from routes.active_order import router as active_order_router
from routes.add_data import router as add_router
from routes.get_data import router as get_router
from routes.login import router as login_router
from routes.print_order import router as print_router
from routes.stock import router as stock_router
from routes.working_day import router as working_day_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(add_router)
app.include_router(get_router)
app.include_router(login_router)
app.include_router(active_order_router)
app.include_router(print_router)
app.include_router(stock_router)
app.include_router(analysis_router)
app.include_router(working_day_router)
