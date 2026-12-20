import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError('Identifiants incorrects');
    }
    setLoading(false);
  };

  return (
    <main className="studio-login">
      <section className="studio-login-art" aria-label="IQ Crown Studio">
        <div className="studio-brand"><img src="/logo.png" alt="" /> IQ CROWN <span>STUDIO</span></div>
        <div className="studio-login-caption">
          <span className="studio-eyebrow">CONSOLE D’EXPLOITATION</span>
          <p>Tout le jeu.<br />Un seul espace.</p>
          <small>Contenu, communauté et événements.</small>
        </div>
      </section>
      <section className="studio-login-access" aria-labelledby="login-heading">
        <div className="studio-login-form">
          <span className="studio-eyebrow">ESPACE ADMINISTRATEUR</span>
          <h1 id="login-heading">Connexion</h1>
          <p>Connectez-vous avec votre compte administrateur IQ Crown.</p>
          {error && <div className="studio-alert" role="alert">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Adresse e-mail</label>
              <input id="login-email" className="form-input" type="email" autoComplete="username"
                value={email} onChange={e => setEmail(e.target.value)} placeholder="nom@exemple.com" required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Mot de passe</label>
              <input id="login-password" className="form-input" type="password" autoComplete="current-password"
                value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
              {loading ? 'Connexion en cours…' : 'Se connecter'}
            </button>
          </form>
          <footer>IQ Crown · <a href="/privacy" className="link">Confidentialité</a></footer>
        </div>
      </section>
    </main>
  );
};
