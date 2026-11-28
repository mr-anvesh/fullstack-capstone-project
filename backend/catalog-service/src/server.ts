import app from "./app.js";
import { connectRedis } from './config/redis.js';

await connectRedis();

app.listen(process.env.PORT || 4003);