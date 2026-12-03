
import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Eye, EyeOff, MapPin, LogOut, Store,
  UserRound, ShieldCheck
} from 'lucide-react';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function Brand({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'compact' : ''}`}>
      <div className="mark"><MapPin size={24} /></div>
      <div><b>CONNECTA</b><small>RECOLECCIÓN</small></div>
    </div>
  );
}

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function getProfile(user) {
    const { data, error } = await supabase
      .from('perfiles_equipo')
      .select('nombre_completo,rol,activo')
      .eq('id', user.id)
      .maybeSingle();

    if (error) throw error;

    if (!data || !data.activo) {
      await supabase.auth.signOut();
      throw new Error(
        'Tu usuario no tiene un perfil activo en el equipo CONNECTA. Comunícate con el administrador.'
      );
    }

    setProfile(data);
  }

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let alive = true;

    if (window.location.hash.includes('type=recovery')) {
      setRecoveryMode(true);
    }

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!alive) return;

      if (s?.user) {
        try {
          await getProfile(s.user);
          if (alive) setSession(s);
        } catch (e) {
          if (alive) setError(e.message);
        }
      }

      if (alive) setLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setError('');
        setNotice('');
      }

      setSession(s);

      if (!s) {
        setProfile(null);
      }
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  async function login(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) throw error;

      await getProfile(data.user);
      setSession(data.session);
    } catch (err) {
      setError(err.message || 'No fue posible iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden. Verifícalas.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      await supabase.auth.signOut();

      setRecoveryMode(false);
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
      setNotice('¡Contraseña actualizada correctamente! Ya puedes iniciar sesión.');
    } catch (err) {
      setError(err.message || 'No fue posible actualizar la contraseña.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPassword('');
  }

  if (loading) {
    return (
      <main className="page">
        <div className="card">Cargando CONNECTA…</div>
      </main>
    );
  }

  if (!supabase) {
    return (
      <main className="page">
        <div className="card">
          <Brand />
          <h1>Falta configurar la conexión</h1>
          <p>Debes configurar la URL del proyecto y la clave pública de Supabase.</p>
        </div>
      </main>
    );
  }

  if (recoveryMode) {
    return (
      <main className="page">
        <section className="card">
          <Brand />

          <div className="intro">
            <p className="eyebrow">RECUPERACIÓN DE ACCESO</p>
            <h1>Nueva contraseña</h1>
            <p className="muted">
              Crea una contraseña nueva para tu cuenta de CONNECTA.
            </p>
          </div>

          <form onSubmit={updatePassword}>
            <label htmlFor="newPassword">Nueva contraseña</label>

            <div className="pass">
              <input
                id="newPassword"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Escribe tu nueva contraseña"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                minLength={8}
              />

              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                aria-label={showNew ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showNew ? <EyeOff /> : <Eye />}
                <span>{showNew ? 'Ocultar' : 'Ver'}</span>
              </button>
            </div>

            <label htmlFor="confirmPassword">Confirmar nueva contraseña</label>

            <div className="pass">
              <input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repite tu nueva contraseña"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                minLength={8}
              />

              <button
                type="button"
                onClick={() => setShowConfirm(v => !v)}
                aria-label={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showConfirm ? <EyeOff /> : <Eye />}
                <span>{showConfirm ? 'Ocultar' : 'Ver'}</span>
              </button>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <button className="primary" type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar nueva contraseña'}
            </button>
          </form>

          <p className="security">
            <ShieldCheck size={16} />
            Tu contraseña se actualizará de forma segura en CONNECTA.
          </p>
        </section>
      </main>
    );
  }

  if (session && profile) {
    return (
      <main className="page">
        <section className="dashboard">
          <header>
            <Brand compact />
            <button className="logout" onClick={logout}>
              <LogOut size={17} /> Salir
            </button>
          </header>

          <p className="eyebrow">PANEL DE RECOLECCIÓN</p>
          <h1>¡Bienvenido, {profile.nombre_completo}!</h1>
          <p className="muted">Tu sesión está activa en CONNECTA Recolección.</p>

          <div className="profile">
            <span>
              {profile.rol === 'administrador' ? <ShieldCheck /> : <UserRound />}
            </span>
            <div>
              <b>{profile.rol === 'administrador' ? 'Administrador' : 'Representante'}</b>
              <small>Cuenta activa</small>
            </div>
          </div>

          <h2>¿Qué deseas registrar?</h2>

          <div className="tiles">
            <article>
              <span className="tileicon"><Store /></span>
              <h3>Comercio o establecimiento</h3>
              <p>Tiendas, restaurantes, puestos, negocios desde casa y otros establecimientos.</p>
              <small>Formulario en preparación</small>
            </article>

            <article>
              <span className="tileicon"><UserRound /></span>
              <h3>Prestador independiente</h3>
              <p>Personas que ofrecen servicios por cuenta propia.</p>
              <small>Formulario en preparación</small>
            </article>
          </div>

          <p className="footnote">
            <MapPin size={16} />
            CONNECTA comienza en Caquetá y Putumayo, con visión nacional e internacional.
          </p>

          {error && <p className="error">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="card">
        <Brand />

        <div className="intro">
          <p className="eyebrow">PLATAFORMA INTERNA</p>
          <h1>Inicia sesión</h1>
          <p className="muted">
            Ingresa con tu cuenta autorizada del equipo CONNECTA.
          </p>
        </div>

        <form onSubmit={login}>
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="tucorreo@ejemplo.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Contraseña</label>

          <div className="pass">
            <input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Escribe tu contraseña"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              onClick={() => setShow(v => !v)}
              aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {show ? <EyeOff /> : <Eye />}
              <span>{show ? 'Ocultar' : 'Ver'}</span>
            </button>
          </div>

          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="success" role="status">{notice}</p>}

          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Ingresando…' : 'Ingresar a CONNECTA'}
          </button>
        </form>

        <p className="security">
          <ShieldCheck size={16} />
          Acceso exclusivo para integrantes autorizados.
        </p>
      </section>

      <footer>
        CONNECTA · Encuentra lo que necesitas, donde lo necesitas.
      </footer>
    </main>
  );
}

