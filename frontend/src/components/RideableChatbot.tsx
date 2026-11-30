import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const STARTER_PROMPTS = [
  'Compare Car, Auto & Bike fares',
  'How does Shared Auto work?',
  'How do I book & pay?',
  'How to become a driver?',
];

const RideableChatbot: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi! I am the Rideable AI Assistant. Ask me anything about Cars, Standard/Shared Autos, Bike Taxis, fares, shared route matching, payments, SOS safety, or driver onboarding!',
    },
  ]);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await api.post('/chat', {
        messages: nextMessages,
        userContext: user ? { name: user.name, role: user.role } : undefined,
      });
      const reply = res.data?.data?.reply || 'Sorry, I could not generate a response right now.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Unable to reach Rideable AI right now. Please make sure the backend server is running and try again.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button (Bottom-Left so it never overlaps SOS/Quick Actions on Bottom-Right) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Rideable AI Assistant"
        title="Rideable AI Chatbot"
        className="rideable-chat-fab"
        style={{
          position: 'fixed',
          bottom: '20px',
          left: '20px',
          zIndex: 1100,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.8rem 1.15rem',
          borderRadius: '999px',
          border: 'none',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          color: 'white',
          fontWeight: 700,
          fontSize: '0.92rem',
          boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
          cursor: 'pointer',
        }}
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
        <span>{open ? 'Close AI' : 'Rideable AI'}</span>
      </button>

      {/* Chat Drawer */}
      {open && (
        <div
          className="rideable-chat-window card"
          style={{
            position: 'fixed',
            bottom: '76px',
            left: '16px',
            width: 'min(380px, calc(100vw - 32px))',
            height: 'min(520px, calc(100vh - 110px))',
            zIndex: 1100,
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            overflow: 'hidden',
            boxShadow: '0 16px 48px rgba(0, 0, 0, 0.25)',
            border: '1px solid var(--border-color)',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: 'white',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bot size={20} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Rideable AI Assistant</div>
                <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>24/7 Smart Ride Help</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      role: 'assistant',
                      content: 'Chat cleared! How can I help you with Rideable?',
                    },
                  ])
                }
                title="Clear chat"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '0.35rem',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '0.35rem',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              background: 'var(--bg-color)',
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background: m.role === 'user' ? 'var(--primary-color)' : 'var(--bg-secondary)',
                  color: m.role === 'user' ? 'white' : 'var(--text-color)',
                  fontSize: '0.88rem',
                  lineHeight: 1.45,
                  whiteSpace: 'pre-wrap',
                  border: m.role === 'assistant' ? '1px solid var(--border-color)' : 'none',
                }}
              >
                {m.content}
              </div>
            ))}

            {sending && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '14px',
                  background: 'var(--bg-secondary)',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                }}
              >
                Thinking...
              </div>
            )}

            {/* Quick prompts when conversation is fresh */}
            {messages.length <= 2 && !sending && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    style={{
                      fontSize: '0.75rem',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '999px',
                      border: '1px solid var(--primary-color)',
                      background: 'transparent',
                      color: 'var(--primary-color)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              display: 'flex',
              gap: '0.5rem',
              padding: '0.65rem',
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-color)',
            }}
          >
            <input
              type="text"
              className="input"
              placeholder="Ask about fares, shared auto, booking..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{ flex: 1, padding: '0.6rem 0.8rem', fontSize: '0.88rem' }}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              style={{
                padding: '0 0.9rem',
                borderRadius: 'var(--border-radius)',
                border: 'none',
                background: 'var(--primary-color)',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Send message"
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default RideableChatbot;
