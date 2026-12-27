"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const api_js_1 = __importDefault(require("./routes/api.js"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: [
        FRONTEND_URL,
        'https://drpits.com',
        'https://www.drpits.com',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json());
app.get('/', (_req, res) => {
    res.json({
        name: 'DRP IT Services Backend API',
        docs: '/api/health',
    });
});
app.use('/api', api_js_1.default);
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`DRP IT Services backend running on http://localhost:${PORT}`);
    });
}
exports.default = app;
