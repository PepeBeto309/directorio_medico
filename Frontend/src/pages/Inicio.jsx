import { Link } from "react-router-dom";

export default function Inicio()
{
  return (
    <section>
      <h2>Bienvenido</h2>
      <p>
        Directorio Laguna concentra negocios de torreón, Gómez Palacio, Lerdo, Matamoros y toda la Laguna. Explora el catálogo o da de alta uno nuevo.
      </p>
      <p>
        <Link to="/negocios">Ver negocios</Link>
        {' • '}
        <Link to="/negocios/nuevo">Registrar negocio</Link>
      </p>
    </section>
  );
}