import React, { useState } from 'react'

export default function CsvUploadPage(){
  const [log, setLog] = useState(null)

  async function handleUpload(e){
  e.preventDefault()

  const file = e.target.file.files[0]
  if (!file) {
    setLog({ erro: 'Selecione um arquivo CSV antes de enviar.' })
    return
  }

  const fd = new FormData()
  fd.append('file', file)

  const r = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/import/csv', {
    method: 'POST',
    body: fd
  })

  if (!r.ok) {
    setLog({ erro: await r.text() })
    return
  }

  const j = await r.json()
  setLog(j)
}

  return (
    <div>
      <h2>Importar CSV</h2>
      <div className="section">
        <form onSubmit={handleUpload} style={{display:'flex', gap:10, alignItems:'center'}}>
          <input type="file" name="file" accept=".csv" />
          <button type="submit">Enviar</button>
        </form>
      </div>

      <h3 style={{marginTop:16}}>Relatório</h3>
<div className="section">
  {!log && <p>Aguardando upload...</p>}

  {log?.erro && (
    <p style={{color:'#b00020', margin:0}}>{log.erro}</p>
  )}

  {log && !log.erro && (
    <>
      <p><strong>Processados:</strong> {log.processados}</p>
      <p><strong>Inseridos:</strong> {log.inseridos}</p>
      <p><strong>Erros:</strong> {log.erros?.length || 0}</p>

      {log.erros?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Linha</th>
              <th>Motivo</th>
              <th>Conteúdo</th>
            </tr>
          </thead>
          <tbody>
            {log.erros.map((erro, index) => (
              <tr key={index}>
                <td>{erro.linha}</td>
                <td>{erro.motivo}</td>
                <td>{erro.conteudo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )}
</div>
    </div>
  )
}
