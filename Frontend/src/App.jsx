import { Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import ConsultoriosLista from './pages/ConsultoriosLista.jsx';
import ConsultorioDetalle from './pages/ConsultorioDetalle.jsx';
import ConsultorioNuevo from './pages/ConsultorioNuevo.jsx';
import NoEncontrada from './pages/NoEncontrada.jsx';

export default function App() {
  return (
    <>
      <Header />
      <main className="app-shell">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/consultorios" element={<ConsultoriosLista />} />
          <Route path="/consultorios/nuevo" element={<ConsultorioNuevo />} />
          <Route path="/consultorios/:id" element={<ConsultorioDetalle />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}
