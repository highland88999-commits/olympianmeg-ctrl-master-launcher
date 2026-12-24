import { useState } from 'react'
import { supabase } from '@/lib/battleship/supabase'
import { useGameStore } from '@/store/battleship/useGameStore'
import OasisLinkedHost from '@/components/battleship/OasisLinkedHost'
import FriendInvite from '@/components/pvp/FriendInvite'
import { createLinkedLobby } from '@/lib/battleship/oasis-adapter'
import Link from 'next/link'
import { AresIcon, AresLoader } from '@/components/ares/ares-chrome'
import { BATTLESHIP_LOBBY_WRAPS as W, lobbyWrapBg, lobbyWrapText } from '@/lib/battleship/lobby-wraps'

// Water button: catalog ocean wrap surface, foam-filled letters
// (Merlin, Dec 24 2026: lobby more water themed).
function WaterButton({ icon, wrap, overlay, onClick, disabled, className = '', children }: any) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg border border-cyan-200/50 px-5 py-3 text-xs font-bold uppercase shadow-[0_0_22px_rgba(34,211,238,0.25)] transition-all hover:brightness-125 hover:shadow-[0_0_28px_rgba(34,211,238,0.45)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      style={{ letterSpacing: '0.22em', ...lobbyWrapBg(wrap, overlay) }}
    >
      {icon && <AresIcon name={icon} className="h-4 w-4 shrink-0" style={{ color: '#cffafe', filter: 'drop-shadow(0 1px 2px rgba(0,20,35,0.9))' }} />}
      <span style={lobbyWrapText(W.foam, 'rgba(236,254,255,0.62), rgba(207,250,254,0.62)')}>{children}</span>
    </button>
  )
}

export default function Lobby() {
  const setGameMode = useGameStore(state => state.setGameMode)
  const setRoomId = useGameStore(state => state.setRoomId)

  const [roomInput, setRoomInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [inviteCode, setInviteCode] = useState(null)
  const [userId, setUserId] = useState(null)

  const handleStartPvE = () => {
    setGameMode('pve')
    setRoomId('local-ai', true)
  }

  const handleCreatePvP = async () => {
    setLoading(true)
    setErrorMsg('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    const newRoomCode = Math.random().toString(36).substring(2, 8).toUpperCase()
    const { error } = await supabase
      .from('olympus_battleship_rooms')
      .insert([{ room_code: newRoomCode, host_id: user.id, status: 'waiting' }])

    if (error) {
      setErrorMsg('Failed to create a game room.')
      setLoading(false)
      return
    }

    setGameMode('pvp')
    setRoomId(newRoomCode, true)
  }

  const handleJoinPvP = async () => {
    if (roomInput.length !== 6) return
    setLoading(true)
    setErrorMsg('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    const { data: room, error } = await supabase
      .from('olympus_battleship_rooms')
      .select('*')
      .eq('room_code', roomInput)
      .single()

    if (error || !room || room.status !== 'waiting') {
      setErrorMsg('Room not found or already full.')
      setLoading(false)
      return
    }

    await supabase
      .from('olympus_battleship_rooms')
      .update({ guest_id: user.id, status: 'playing' })
      .eq('room_code', roomInput)

    setGameMode('pvp')
    setRoomId(roomInput, false)
  }

  // Friend invites (PvP baseline): create the linked lobby (code lives in
  // both the native battleship table and oasis_rooms), then open the friend
  // picker. Invited friends accept and land on /battleship?code=XXXXXX,
  // which the OasisDeepLinkJoiner seats into both rows.
  const handleInviteFriends = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setErrorMsg('Sign in to invite friends.'); setLoading(false); return }
      setUserId(user.id)
      const { code } = await createLinkedLobby(supabase, { userId: user.id })
      setInviteCode(code)
    } catch (e) {
      setErrorMsg((e && e.message) || 'Could not create a battle room.')
    }
    setLoading(false)
  }

  const closeInvitePicker = () => {
    const code = inviteCode
    setInviteCode(null)
    if (code) {
      setGameMode('pvp')
      setRoomId(code, true)
    }
  }

  // onRoomReady(code: string): the picker confirms it is bound to our linked
  // lobby. Seating deliberately stays in onClose, not here — the picker must
  // remain mounted as the live waiting UI (accept/decline feed), and seating
  // the game unmounts this Lobby (page renders the board when roomId is set).
  const handleRoomReady = (code: string) => {
    if (code && code !== inviteCode) setInviteCode(code)
  }

  return (
    <>
    {/* Water-themed lobby (Merlin, Dec 24 2026): rogue wave + gale sea
        wraps drift behind the card; every surface and letter wears an
        ocean graphic. */}
    <div
      className="battleship-lobby-water absolute z-20 flex items-center justify-center w-full h-full overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(2,24,38,0.5), rgba(1,12,24,0.82)), url(${W.rogueWave}), url(${W.galeSea})`,
        backgroundSize: 'cover, cover, cover',
        backgroundPosition: 'center, center 30%, center 70%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <style>{`
        @keyframes battleship-water-drift {
          0% { background-position: center, 50% 30%, 50% 70%; }
          50% { background-position: center, 54% 38%, 46% 62%; }
          100% { background-position: center, 50% 30%, 50% 70%; }
        }
        .battleship-lobby-water { animation: battleship-water-drift 26s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .battleship-lobby-water { animation: none; } }
        .battleship-code-input::placeholder { background-image: linear-gradient(rgba(207,250,254,0.55), rgba(207,250,254,0.55)), url(${W.foam}); background-size: cover; -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
      `}</style>
      <div
        className="relative flex flex-col items-center gap-8 p-6 sm:p-10 border border-cyan-300/40 rounded-xl shadow-[0_0_44px_rgba(34,211,238,0.28)] w-[450px] max-w-[94vw] max-h-[94dvh] overflow-y-auto"
        style={lobbyWrapBg(W.depths, 'rgba(2,32,48,0.76), rgba(1,16,30,0.88)')}
      >
        {/* Foam texture over the deep-water card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url('${W.foam}')`,
            backgroundSize: '256px 256px',
            opacity: 0.16,
          }}
        />
        <div className="relative text-center">
          <div
            className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-cyan-200/60 shadow-[0_0_24px_rgba(34,211,238,0.4)]"
            style={lobbyWrapBg(W.foam, 'rgba(8,80,110,0.45), rgba(3,40,65,0.6)')}
          >
            <AresIcon name="anchor" className="h-9 w-9" style={{ color: '#cffafe', filter: 'drop-shadow(0 1px 3px rgba(0,20,35,0.9))' }} />
          </div>
          <h1
            className="text-4xl font-black tracking-[0.2em] mb-2"
            style={lobbyWrapText(W.foam, 'rgba(186,242,255,0.5), rgba(103,232,249,0.32)', 'drop-shadow(0 0 16px rgba(34,211,238,0.55)) drop-shadow(0 2px 3px rgba(0,20,35,0.9))')}
          >
            LOBBY
          </h1>
          <p className="text-xs font-bold tracking-widest" style={lobbyWrapText(W.spray, 'rgba(165,243,252,0.66), rgba(165,243,252,0.66)')}>CHOOSE GAME MODE</p>
        </div>

        <div className="relative flex flex-col w-full gap-4">
          {loading ? (
            <AresLoader label="SIGNALING FLEET" />
          ) : (
            <>
          <WaterButton icon="robot" wrap={W.calmSea} overlay="rgba(4,90,110,0.42), rgba(2,45,70,0.55)" onClick={handleStartPvE} className="w-full">Play vs Computer</WaterButton>

          <div className="flex items-center gap-4 my-2">
            <div className="flex-1" style={{ borderTop: '2px solid transparent', borderImage: `url(${W.foam}) 30 stretch`, opacity: 0.7 }} />
            <span className="font-mono text-xs font-bold" style={lobbyWrapText(W.foam, 'rgba(236,254,255,0.7), rgba(236,254,255,0.7)')}>OR</span>
            <div className="flex-1" style={{ borderTop: '2px solid transparent', borderImage: `url(${W.foam}) 30 stretch`, opacity: 0.7 }} />
          </div>

          <WaterButton icon="users" wrap={W.galeSea} overlay="rgba(6,60,95,0.45), rgba(2,30,55,0.6)" onClick={handleCreatePvP} className="w-full">Host Multiplayer Game</WaterButton>

          {/* Friend invites (PvP baseline): linked lobby + directed invites. */}
          <WaterButton icon="users" wrap={W.buildingSea} overlay="rgba(5,80,100,0.42), rgba(2,40,62,0.56)" onClick={handleInviteFriends} disabled={loading} className="w-full">Invite Friends</WaterButton>

          {/* OASIS adapter: same battle, shareable 6-char code + deep link. */}
          <OasisLinkedHost />

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="ENTER 6-DIGIT CODE"
              maxLength={6}
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              disabled={loading}
              className="battleship-code-input w-full px-4 py-3 font-mono text-center uppercase transition-all border border-cyan-300/50 rounded-lg outline-none focus:border-cyan-100 focus:shadow-[0_0_18px_rgba(34,211,238,0.4)] disabled:opacity-50"
              style={{ ...lobbyWrapBg(W.depths, 'rgba(1,20,36,0.55), rgba(1,12,26,0.68)'), ...lobbyWrapText(W.foam, 'rgba(236,254,255,0.66), rgba(207,250,254,0.66)'), caretColor: '#a5f3fc' }}
            />
            <WaterButton icon="check" wrap={W.peakSea} overlay="rgba(4,70,95,0.45), rgba(2,36,58,0.58)" onClick={handleJoinPvP} disabled={roomInput.length !== 6} className="shrink-0">JOIN</WaterButton>
          </div>
            </>
          )}
          {errorMsg && <p className="mt-2 text-xs font-bold text-center animate-pulse" style={lobbyWrapText(W.spray, 'rgba(254,205,211,0.78), rgba(254,205,211,0.78)')}>{errorMsg}</p>}
        </div>

        <Link
          href="/battleship/profile"
          className="relative mt-4 text-xs font-bold tracking-widest uppercase border-b border-cyan-300/40 transition hover:brightness-150"
          style={lobbyWrapText(W.foam, 'rgba(207,250,254,0.62), rgba(207,250,254,0.62)')}
        >
          Manage Profile &amp; Friends
        </Link>
      </div>
    </div>
    {inviteCode && (
      <FriendInvite
        supabase={supabase}
        userId={userId}
        gameSlug="battleship"
        gameName="Battleship"
        minPlayers={2}
        maxPlayers={2}
        existingRoomCode={inviteCode}
        onRoomReady={handleRoomReady}
        onClose={closeInvitePicker}
      />
    )}
    </>
  )
}


