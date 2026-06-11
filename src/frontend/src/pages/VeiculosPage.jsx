import React, { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'

const emptyForm = { placa:'', modelo:'', ano:'', clienteId:'' }

export default function VeiculosPage(){
  const qc = useQueryClient()
  const [clienteId, setClienteId] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState(emptyForm)

  const clientes = useQuery({
    queryKey:['clientes-mini'],
    queryFn:() => apiGet('/api/clientes?pagina=1&tamanho=100')
  })

  const veiculos = useQuery({
    queryKey:['veiculos', clienteId],
    queryFn:() => apiGet(`/api/veiculos${clienteId?`?clienteId=${clienteId}`:''}`)
  })

  useEffect(()=>{
    if(clientes.data?.itens?.length && !clienteId){
      const primeiroClienteId = clientes.data.itens[0].id
      setClienteId(primeiroClienteId)
      setForm(f => ({...f, clienteId: primeiroClienteId}))
    }
  }, [clientes.data])

  const resetForm = () => {
    setEditingId(null)
    setErro('')
    setForm({ ...emptyForm, clienteId })
  }

  const buildPayload = () => ({
    placa: form.placa,
    modelo: form.modelo,
    ano: form.ano ? Number(form.ano) : null,
    clienteId: form.clienteId || clienteId
  })

  const onError = err => setErro(err?.message || 'Não foi possível salvar o veículo.')

  const create = useMutation({
    mutationFn: data => apiPost('/api/veiculos', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['veiculos'] })
      resetForm()
    },
    onError
  })

  const update = useMutation({
    mutationFn: ({id, data}) => apiPut(`/api/veiculos/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['veiculos'] })
      resetForm()
    },
    onError
  })

  const remover = useMutation({
    mutationFn: id => apiDelete(`/api/veiculos/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey:['veiculos'] })
  })

  const salvar = () => {
    setErro('')
    const data = buildPayload()
    editingId ? update.mutate({ id: editingId, data }) : create.mutate(data)
  }

  const editar = veiculo => {
    setEditingId(veiculo.id)
    setErro('')
    setForm({
      placa: veiculo.placa || '',
      modelo: veiculo.modelo || '',
      ano: veiculo.ano ?? '',
      clienteId: veiculo.clienteId || clienteId
    })
  }

  return (
    <div>
      <h2>Veículos</h2>

      <div className="section">
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <label>Cliente: </label>
          <select
            value={clienteId}
            onChange={e=>{
              setClienteId(e.target.value)
              setForm(f=>({...f, clienteId:e.target.value}))
            }}
          >
            {clientes.data?.itens?.map(c => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>
      </div>

      <h3>{editingId ? 'Editar veículo' : 'Novo veículo'}</h3>

      <div className="section">
        {erro && <p style={{color:'#b00020', marginTop:0}}>{erro}</p>}

        <div className="grid grid-4">
          <input
            placeholder="Placa"
            value={form.placa}
            onChange={e=>setForm({...form, placa:e.target.value})}
          />

          <input
            placeholder="Modelo"
            value={form.modelo}
            onChange={e=>setForm({...form, modelo:e.target.value})}
          />

          <input
            placeholder="Ano"
            value={form.ano}
            onChange={e=>setForm({...form, ano:e.target.value})}
          />

          <select
            value={form.clienteId || clienteId}
            onChange={e=>setForm({...form, clienteId:e.target.value})}
          >
            {clientes.data?.itens?.map(c => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>

          {editingId && (
            <button className="btn-ghost" onClick={resetForm}>
              Cancelar
            </button>
          )}

          <button onClick={salvar}>
            {editingId ? 'Atualizar' : 'Salvar'}
          </button>
        </div>
      </div>

      <h3 style={{marginTop:16}}>Lista</h3>

      <div className="section">
        {veiculos.isLoading? <p>Carregando...</p> : (
          <table>
            <thead>
              <tr>
                <th>Placa</th>
                <th>Modelo</th>
                <th>Ano</th>
                <th>ClienteId</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {veiculos.data?.map(v=>(
                <tr key={v.id}>
                  <td>{v.placa}</td>
                  <td>{v.modelo}</td>
                  <td>{v.ano ?? '-'}</td>
                  <td>{v.clienteId}</td>
                  <td style={{display:'flex', gap:8}}>
                    <button className="btn-ghost" onClick={()=>editar(v)}>Editar</button>
                    <button className="btn-ghost" onClick={()=>remover.mutate(v.id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}