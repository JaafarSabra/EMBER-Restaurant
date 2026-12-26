import { app } from "./app.js";
const port = Number(process.env.PORT || 4173);
app.listen(port, process.env.RENDER ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("EMBER http://127.0.0.1:" + port),
);
