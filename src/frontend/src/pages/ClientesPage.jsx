import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'

const emptyForm = {
  nome: '',
  telefone: '',
  endereco: '',
  mensalista: false,
  valorMensalidade: ''
}

export default function ClientesPage(){
  const qc = useQueryClient()
  const [filtro, setFiltro] = useState('')
  const [mensalista, setMensalista] = useState('all')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')

  const q = useQuery({
    queryKey:['clientes', filtro, mensalista],
    queryFn:() => apiGet(`/api/clientes?pagina=1&tamanho=20&filtro=${encodeURIComponent(filtro)}&mensalista=${mensalista}`)
  })

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
  }

  const payload = () => ({
    nome: form.nome.trim(),
    telefone: form.telefone.trim(),
    endereco: form.endereco.trim(),
    mensalista: form.mensalista,
    valorMensalidade: form.valorMensalidade ? Number(form.valorMensalidade) : null
  })

  const onError = (err) => {
    setError(err?.message || 'Não foi possível salvar o cliente.')
  }

  const create = useMutation({
    mutationFn: data => apiPost('/api/clientes', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['clientes'] })
      resetForm()
    },
    onError
  })

  const update = useMutation({
    mutationFn: ({ id, data }) => apiPut(`/api/clientes/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['clientes'] })
      resetForm()
    },
    onError
  })

  const remover = useMutation({
    mutationFn: id => apiDelete(`/api/clientes/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey:['clientes'] })
  })

  const edit = (cliente) => {
    setEditingId(cliente.id)
    setError('')
    setForm({
      nome: cliente.nome ?? '',
      telefone: cliente.telefone ?? '',
      endereco: cliente.endereco ?? '',
      mensalista: !!cliente.mensalista,
      valorMensalidade: cliente.valorMensalidade ?? ''
    })
  }

  const save = () => {
    setError('')
    const data = payload()

    if (!data.nome || !data.telefone) {
      setError('Nome e telefone são obrigatórios.')
      return
    }

    editingId
      ? update.mutate({ id: editingId, data })
      : create.mutate(data)
  }

  const saving = create.isPending || update.isPending

  return (
    <div>
      <h2>Clientes</h2>

      <div className="section">
        <div className="grid grid-3">
          <input placeholder="Buscar por nome" value={filtro} onChange={e=>setFiltro(e.target.value)} />
          <select value={mensalista} onChange={e=>setMensalista(e.target.value)}>
            <option value="all">Todos</option>
            <option value="true">Mensalistas</option>
            <option value="false">Não mensalistas</option>
          </select>
          <div/>
        </div>
      </div>

      <h3>{editingId ? 'Editar cliente' : 'Novo cliente'}</h3>

      <div className="section">
        {error && <p style={{ color:'#b00020', marginTop:0 }}>{error}</p>}

        <div className="grid grid-4">
          <input placeholder="Nome" value={form.nome} onChange={e=>setForm({...form, nome:e.target.value})}/>
          <input placeholder="Telefone" value={form.telefone} onChange={e=>setForm({...form, telefone:e.target.value})}/>
          <input placeholder="Endereço" value={form.endereco} onChange={e=>setForm({...form, endereco:e.target.value})}/>

          <label style={{display:'flex', alignItems:'center', gap:8}}>
            <input type="checkbox" checked={form.mensalista} onChange={e=>setForm({...form, mensalista:e.target.checked})}/>
            Mensalista
          </label>

          <input placeholder="Valor mensalidade" value={form.valorMensalidade} onChange={e=>setForm({...form, valorMensalidade:e.target.value})}/>

          <div/>

          {editingId ? (
            <button className="btn-ghost" onClick={resetForm}>Cancelar</button>
          ) : (
            <div/>
          )}

          <button onClick={save} disabled={saving}>
            {saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Salvar'}
          </button>
        </div>
      </div>

      <h3 style={{marginTop:16}}>Lista</h3>

      <div className="section">
        {q.isLoading ? <p>Carregando...</p> : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>Mensalista</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {q.data.itens.map(c=>(
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  <td>{c.telefone}</td>
                  <td>{c.mensalista ? 'Sim' : 'Não'}</td>
                  <td>
                    <button className="btn-ghost" onClick={()=>edit(c)}>Editar</button>
                    <button className="btn-ghost" onClick={()=>remover.mutate(c.id)}>Excluir</button>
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