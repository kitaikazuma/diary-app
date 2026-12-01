import "./styles/base.css";
import "./styles/calendar.css";
import { startRouter } from "./router";

startRouter(document.querySelector<HTMLDivElement>("#app")!);
