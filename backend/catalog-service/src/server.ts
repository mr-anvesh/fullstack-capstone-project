import app from "./app.js";
import { connectRedis } from './config/redis.js';

(async () => {
    await connectRedis();
    app.listen(process.env.PORT, () => {
    console.log(`Catalog Service Started at PORT : ${process.env.PORT}`);
    });
})();