import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Avatar from '../components/Avatar'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function Messagerie() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const contactIdFromUrl = searchParams.get('contact')

  const [contacts, setContacts] = useState([])
  const [activeContact, setActiveContact] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const messagesEndRef = useRef(null)

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const response = await api.get(`/messages/contacts/${user.id}`)
        let list = response.data

        if (contactIdFromUrl) {
          const existing = list.find(c => c.id.toString() === contactIdFromUrl)
          if (existing) {
            setActiveContact(existing)
          } else {
            const resContact = await api.get(`/messages/contact/${contactIdFromUrl}`)
            list = [resContact.data, ...list]
            setActiveContact(resContact.data)
          }
        } else if (list.length > 0) {
          setActiveContact(list[0])
        }

        setContacts(list)
      } catch (error) {
        console.error('Erreur chargement contacts', error)
      } finally {
        setLoading(false)
      }
    }
    if (user) fetchContacts()
  }, [user, contactIdFromUrl])

  useEffect(() => {
    if (!activeContact) return

    const fetchMessages = async () => {
      try {
        const response = await api.get(`/messages/${user.id}/${activeContact.id}`)
        setMessages(response.data)
      } catch (error) {
        console.error('Erreur chargement messages', error)
      }
    }

    fetchMessages()
    const interval = setInterval(fetchMessages, 5000)
    return () => clearInterval(interval)
  }, [activeContact, user.id])

  useEffect(() => { scrollToBottom() }, [messages])

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeContact) return

    try {
      const res = await api.post('/messages', {
        sender_id: user.id,
        receiver_id: activeContact.id,
        content: newMessage
      })
      setMessages([...messages, res.data])
      setNewMessage('')
    } catch (error) {
      alert("Erreur lors de l'envoi du message")
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Chargement de la messagerie...</div>

  return (
    <div className="min-h-screen bg-background font-body text-on-surface flex flex-col h-screen">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 flex flex-col gap-4 overflow-hidden">
        <h1 className="font-headline text-[32px] text-on-surface">Messagerie</h1>

        <div className="flex-1 bg-white border border-gray-100 rounded-3xl overflow-hidden flex shadow-sm min-h-0">

          {/* Contacts */}
          <aside className="w-full md:w-80 border-r border-gray-100 flex flex-col">
            <div className="flex-1 overflow-y-auto">
              {contacts.length === 0 ? (
                <p className="p-4 text-sm text-on-surface-variant text-center mt-10">Aucune conversation pour le moment.</p>
              ) : (
                contacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={() => setActiveContact(contact)}
                    className={`w-full text-left p-4 border-b border-gray-100 flex items-center gap-3 transition-colors ${
                      activeContact?.id === contact.id ? 'bg-primary-tint' : 'hover:bg-gray-50'
                    }`}
                  >
                    <Avatar name={contact.name} url={contact.avatar_url} size="w-11 h-11" width={100} />
                    <div className="flex-1 overflow-hidden">
                      <h3 className="font-semibold text-sm text-on-surface truncate">{contact.name}</h3>
                      <p className="text-xs text-on-surface-variant truncate mt-0.5">{contact.last_message || 'Nouvelle conversation'}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          {/* Chat */}
          {activeContact ? (
            <section className="hidden md:flex flex-1 flex-col bg-[#F8FAF8] min-w-0">
              <div className="p-4 border-b border-gray-100 flex items-center gap-3 bg-white">
                <Avatar name={activeContact.name} url={activeContact.avatar_url} size="w-10 h-10" width={100} />
                <div>
                  <h2 className="font-semibold text-on-surface text-sm">{activeContact.name}</h2>
                  <p className="text-[11px] text-on-surface-variant">Campus : {activeContact.campus}</p>
                </div>
              </div>

              <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
                {messages.length === 0 ? (
                  <p className="text-center text-sm text-on-surface-variant mt-10">Dites bonjour à {activeContact.name} !</p>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.sender_id === user.id
                    return (
                      <div key={msg.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                        {!mine && (
                          <Avatar name={activeContact.name} url={activeContact.avatar_url} size="w-7 h-7" text="text-[11px]" width={60} />
                        )}
                        <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                          mine ? 'bg-primary text-white rounded-br-md' : 'bg-white border border-gray-100 text-on-surface rounded-bl-md'
                        }`}>
                          {msg.content}
                          <div className={`text-[10px] mt-1 text-right ${mine ? 'text-white/70' : 'text-gray-400'}`}>
                            {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                        {mine && (
                          <Avatar name={user.name} url={user.avatar_url} size="w-7 h-7" text="text-[11px]" width={60} />
                        )}
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-100 bg-white flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Écrivez votre message..."
                  className="flex-1 px-5 py-2.5 rounded-full border border-gray-200 focus:border-primary outline-none text-sm"
                />
                <button type="submit" className="px-5 py-2.5 rounded-full bg-gray-900 text-white font-semibold hover:bg-primary transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span className="hidden sm:inline">Envoyer</span>
                </button>
              </form>
            </section>
          ) : (
            <div className="hidden md:flex flex-1 items-center justify-center bg-[#F8FAF8] text-on-surface-variant text-sm">
              Sélectionnez une conversation pour commencer
            </div>
          )}
        </div>
      </main>
    </div>
  )
}