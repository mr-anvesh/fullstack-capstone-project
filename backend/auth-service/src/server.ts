import app from "./app.js";

app.listen(process.env.PORT, () => 
    console.log(`Auth Service is running on PORT: ${process.env.PORT}`)
);