import { useEffect, useRef, useState } from 'react';
import { Button, Text } from '@mantine/core';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Field from './field/field';
import { ModeOverlay } from './ModeOverlay';
import { replaceGameState, resetGameState, resetIsWhiteTurn, setIsWhiteTurn, store, type RootState } from './data';
import { clearGuestGame, loadGuestGame, saveGuestGame } from './guestGameStorage';
import { clearHostGame, loadHostGame, saveHostGame } from './hostGameStorage';
import { clearSoloGame, loadSoloGame, saveSoloGame } from './soloGameStorage';
import { usePeerConnection, type PeerMessage, type PieceColor } from './usePeerConnection';
import actionButtonClasses from '../../styles/actionButton.module.css';
import styles from './CheckersGame.module.css';

function getTypeGame(): 'solo' | 'host' | 'guest' | null {
  if (loadHostGame()) {
    return 'host';
  }
  if (loadGuestGame()) {
    return 'guest';
  }
  if (loadSoloGame()) {
    return 'solo';
  }
  return null;
}

export function CheckersGame() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const gameState = useSelector((state: RootState) => state.gameState);
  const isWhiteTurn = useSelector((state: RootState) => state.isWhiteTurn);
  const [fullscreen, setFullscreen] = useState(false);
  const [modeOverlayOpen, setModeOverlayOpen] = useState(true);
  const [playMode, setPlayMode] = useState<'solo' | 'host' | 'guest' | null>(null);
  const [typeGame] = useState(getTypeGame);
  const [localColor, setLocalColor] = useState<PieceColor | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const {
    status,
    roomCode,
    error,
    createRoom,
    joinRoom,
    cleanup,
    sendGameState,
    setOnData,
  } = usePeerConnection();
  const side = t(isWhiteTurn ? 'home.checkersSideWhite' : 'home.checkersSideBlack');

  useEffect(() => {
    if (fullscreen) {
      rootRef.current?.focus();
    }
  }, [fullscreen]);

  useEffect(() => {
    setOnData((data) => {
      const message = data as PeerMessage;
      if (!message || !message.type) {
        return;
      }

      if (message.type === 'color') {
        setLocalColor(message.hostColor === 'white' ? 'black' : 'white');
        return;
      }

      if (message.type === 'state' && message.gameState) {
        dispatch(replaceGameState(message.gameState));
        dispatch(setIsWhiteTurn(message.isWhiteTurn));
      }
    });

    return () => setOnData(null);
  }, [dispatch, setOnData]);

  useEffect(() => {
    if (playMode !== 'solo' || modeOverlayOpen) {
      return;
    }

    saveSoloGame({
      gameState,
      isWhiteTurn,
    });
  }, [gameState, isWhiteTurn, playMode, modeOverlayOpen]);

  useEffect(() => {
    if (playMode !== 'host' || !roomCode || !localColor) {
      return;
    }
    if (status !== 'hosting' && status !== 'connected') {
      return;
    }

    saveHostGame({
      gameState,
      isWhiteTurn,
      hostColor: localColor,
      roomCode,
    });
  }, [gameState, isWhiteTurn, playMode, roomCode, localColor, status]);

  useEffect(() => {
    if (playMode !== 'guest' || !roomCode) {
      return;
    }
    if (status !== 'connecting' && status !== 'connected') {
      return;
    }

    saveGuestGame({ roomCode });
  }, [playMode, roomCode, status]);

  useEffect(() => {
    if (status !== 'connected' || playMode !== 'host') {
      return;
    }

    const state = store.getState();
    sendGameState(state.gameState, state.isWhiteTurn);
  }, [status, playMode, sendGameState]);

  return (
    <div
      ref={rootRef}
      className={fullscreen ? styles.fullscreen : undefined}
      tabIndex={fullscreen ? -1 : undefined}
      onKeyDown={(event) => {
        if (fullscreen && event.key === 'Escape') {
          setFullscreen(false);
        }
      }}
    >
      <div className={styles.turn}>
        {status === 'connected' && localColor && (
          <Text className={styles.turnColor}>
            {t(localColor === 'white' ? 'home.checkersYouAreWhite' : 'home.checkersYouAreBlack')}
          </Text>
        )}
        <Text className={styles.turnText}>
          {t('home.checkersTurn', { side })}
        </Text>
        <div className={styles.turnActions}>
          <Button
            className={actionButtonClasses.actionButton}
            onClick={() => setFullscreen((value) => !value)}
          >
            {fullscreen ? t('home.checkersExitFullscreen') : t('home.checkersFullscreen')}
          </Button>
        </div>
      </div>
      <div className={styles.board}>
        <div className={styles.boardStage}>
          <Field
            localColor={playMode === 'host' || playMode === 'guest' ? localColor : null}
            onLocalMove={status === 'connected' ? sendGameState : undefined}
          />
          {modeOverlayOpen && (
            <ModeOverlay
              status={status}
              roomCode={roomCode}
              error={error}
              hasResume={typeGame !== null}
              typeGame={typeGame}
              onResume={() => {
                if (typeGame === 'host') {
                  const saved = loadHostGame();
                  if (!saved) {
                    return;
                  }
                  dispatch(replaceGameState(saved.gameState));
                  dispatch(setIsWhiteTurn(saved.isWhiteTurn));
                  setLocalColor(saved.hostColor);
                  setPlayMode('host');
                  createRoom(saved.hostColor, saved.roomCode);
                  return;
                }

                if (typeGame === 'guest') {
                  const saved = loadGuestGame();
                  if (!saved) {
                    return;
                  }
                  setPlayMode('guest');
                  joinRoom(saved.roomCode);
                  return;
                }

                const saved = loadSoloGame();
                if (!saved) {
                  return;
                }
                dispatch(replaceGameState(saved.gameState));
                dispatch(setIsWhiteTurn(saved.isWhiteTurn));
                setPlayMode('solo');
                setLocalColor(null);
                setModeOverlayOpen(false);
              }}
              onNewGame={() => {
                if (typeGame === 'host') {
                  clearHostGame();
                } else if (typeGame === 'guest') {
                  clearGuestGame();
                } else if (typeGame === 'solo') {
                  clearSoloGame();
                }
                cleanup();
                dispatch(resetGameState());
                dispatch(resetIsWhiteTurn());
                setPlayMode(null);
                setLocalColor(null);
              }}
              onSolo={() => {
                cleanup();
                clearSoloGame();
                clearHostGame();
                clearGuestGame();
                dispatch(resetGameState());
                dispatch(resetIsWhiteTurn());
                setLocalColor(null);
                setPlayMode('solo');
                setModeOverlayOpen(false);
              }}
              onCreateRoom={(hostColor) => {
                clearSoloGame();
                clearHostGame();
                clearGuestGame();
                setPlayMode('host');
                setLocalColor(hostColor);
                createRoom(hostColor);
              }}
              onJoinRoom={(code) => {
                clearSoloGame();
                clearHostGame();
                clearGuestGame();
                setPlayMode('guest');
                joinRoom(code);
              }}
              onCleanup={() => {
                cleanup();
                setLocalColor(null);
              }}
              onMultiplayerConnected={() => setModeOverlayOpen(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
