import app from "./app.js";
import { redis } from './config/redis.js';

(async () => {
    await redis.connect();
    app.listen(process.env.PORT, () => {
    console.log(`Booking Service Started at PORT : ${process.env.PORT}`);
    });
})();