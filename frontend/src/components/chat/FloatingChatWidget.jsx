import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Trash2, X } from 'lucide-react';
import apiClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content:
    'Hi! I am your NovaCart Store Assistant. Ask me about product availability, prices, categories, store policies, or your orders.',
};

export default function FloatingChatWidget() {
  const { user } = useAuth();
  const { items: cartItems } = useCart();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const bottomRef = useRef(null);

  useEffect(() => {
    setInput('');
    if (!user?.id) {
      setMessages([INITIAL_MESSAGE]);
      return;
    }

    let active = true;
    apiClient
      .get('/chat/history')
      .then((res) => {
        if (!active) return;
        const saved = res.data?.data?.messages || [];
        setMessages(saved.length > 0 ? saved : [INITIAL_MESSAGE]);
      })
      .catch(() => {
        if (active) setMessages([INITIAL_MESSAGE]);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  async function handleClearHistory() {
    if (!user?.id) {
      setMessages([INITIAL_MESSAGE]);
      return;
    }
    try {
      await apiClient.delete('/chat/history');
      setMessages([INITIAL_MESSAGE]);
    } catch {
      // Keep existing UI state if delete fails
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await apiClient.post('/chat', {
        message: trimmed,
        history: nextMessages.slice(-8),
        cartItems: cartItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
      });
      const reply = res.data?.data?.reply || 'Sorry, I could not generate a response.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (error) {
      const errMsg =
        error.response?.data?.message ||
        'Unable to reach the assistant right now. Please try again in a moment.';
      setMessages((prev) => [...prev, { role: 'assistant', content: errMsg }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open && (
        <div className="chat-window" role="dialog" aria-label="Store Assistant Chat">
          <div className="chat-header">
            <span>AI Store Assistant</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear chat history"
                style={{ background: 'transparent', border: 'none', color: '#b6ab93', cursor: 'pointer' }}
                aria-label="Clear chat history"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#f3e5c0', cursor: 'pointer' }}
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble ${msg.role}`}>
                {msg.content}
              </div>
            ))}
            {loading && <div className="chat-bubble assistant">Typing...</div>}
            <div ref={bottomRef} />
          </div>

          <form className="chat-input-row" onSubmit={handleSend}>
            <input
              className="input"
              placeholder="Ask about products or orders..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !input.trim()}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle AI Store Assistant"
      >
        {open ? <X size={18} /> : <MessageCircle size={18} color="#d4af37" />}
        <span>AI Assistant</span>
      </button>
    </>
  );
}
