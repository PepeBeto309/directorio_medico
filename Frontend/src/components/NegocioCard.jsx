export default function NegocioCard({ negocio }) 
{
  return (
    <article
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        padding: '12px 16px',
        marginBottom: '12px',
      }}
    >
      <h3 style={{ margin: '0 0 4px' }}>{negocio.nombre}</h3>
      <p style={{ margin: 0, color: '#334155' }}>
        {negocio.giro} • {negocio.municipio}
      </p>
      {negocio.telefono && (
        <p style={{ margin: '6px 0 0', fontSize: '0.9rem'}}>
          Tel: {negocio.telefono}
        </p>
      )}
    </article>
  );
}