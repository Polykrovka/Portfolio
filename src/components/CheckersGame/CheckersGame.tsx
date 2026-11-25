import { useEffect, useRef, useState } from 'react';
import { Button, Text } from '@mantine/core';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Field from './field/field';
import { ModeOverlay } from './ModeOverlay';
import { replaceGameState, resetGameState, resetIsWhiteTurn, setIsWhiteTurn, type RootState } from './data';
import { clearSoloGame, loadSoloGame, saveSoloGame } from './soloGameStorage';
import { usePeerConnection, type PeerMessage, type PieceColor } from './usePeerConnection';
import actionButtonClasses from '../../styles/actionButton.module.css';
import styles from './CheckersGame.module.css';

export function CheckersGame() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const gameState = useSelector((state: RootState) => state.gameState);
  const isWhiteTurn = useSelector((state: RootState) => state.isWhiteTurn);
  const [fullscreen, setFullscreen] = useState(false);
  const [modeOverlayOpen, setModeOverlayOpen] = useState(true);
  const [playMode, setPlayMode] = useState<'solo' | null>(null);
  const [hasResume] = useState(() => loadSoloGame() !== null);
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
            localColor={status === 'connected' ? localColor : null}
            onLocalMove={status === 'connected' ? sendGameState : undefined}
          />
          {modeOverlayOpen && (
            <ModeOverlay
              status={status}
              roomCode={roomCode}
              error={error}
              hasResume={hasResume}
              onResume={() => {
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
                clearSoloGame();
                dispatch(resetGameState());
                dispatch(resetIsWhiteTurn());
                setPlayMode(null);
              }}
              onSolo={() => {
                cleanup();
                clearSoloGame();
                dispatch(resetGameState());
                dispatch(resetIsWhiteTurn());
                setLocalColor(null);
                setPlayMode('solo');
                setModeOverlayOpen(false);
              }}
              onCreateRoom={(hostColor) => {
                clearSoloGame();
                setPlayMode(null);
                setLocalColor(hostColor);
                createRoom(hostColor);
              }}
              onJoinRoom={(code) => {
                clearSoloGame();
                setPlayMode(null);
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
