import { Routes, Route } from "react-router-dom";
import Hud from "@/pages/Hud";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Hud />} />
      <Route path="*" element={<Hud />} />
    </Routes>
  );
}
