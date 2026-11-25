import { useEffect, useState } from 'react';
import { Button, Text, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import actionButtonClasses from '../../styles/actionButton.module.css';
import styles from './CheckersGame.module.css';
import type { PeerStatus, PieceColor } from './usePeerConnection';

type OverlayScreen = 'resume' | 'menu' | 'multiplayer' | 'computer';

type ModeOverlayProps = {
  status: PeerStatus;
  roomCode: string | null;
  error: string | null;
  hasResume?: boolean;
  typeGame?: 'solo' | 'host' | 'guest' | null;
  onResume?: () => void;
  onNewGame?: () => void;
  onSolo: () => void;
  onCreateRoom: (hostColor: PieceColor) => void;
  onJoinRoom: (code: string) => void;
  onCleanup: () => void;
  onMultiplayerConnected: () => void;
};

export function ModeOverlay({
  status,
  roomCode,
  error,
  hasResume = false,
  typeGame = null,
  onResume,
  onNewGame,
  onSolo,
  onCreateRoom,
  onJoinRoom,
  onCleanup,
  onMultiplayerConnected,
}: ModeOverlayProps) {
  const { t } = useTranslation();
  const [screen, setScreen] = useState<OverlayScreen>(hasResume ? 'resume' : 'menu');
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    if (status === 'connected') {
      onMultiplayerConnected();
    }
  }, [status]); // overlay closes once when peer connects

  const openMultiplayer = () => {
    setScreen('multiplayer');
  };

  const goBackToMenu = () => {
    onCleanup();
    setJoinCode('');
    setScreen('menu');
  };

  const copyCode = async () => {
    if (!roomCode) {
      return;
    }
    await navigator.clipboard.writeText(roomCode);
  };

  return (
    <div className={styles.modeOverlay}>
      {screen === 'resume' && (
        <div className={styles.modeCard}>
          <Text className={styles.modeTitle}>{t('home.checkersResumeTitle')}</Text>
          <Text className={styles.modeMeta}>
            {t(
              typeGame === 'host'
                ? 'home.checkersResumeHintHost'
                : typeGame === 'guest'
                  ? 'home.checkersResumeHintGuest'
                  : 'home.checkersResumeHint',
            )}
          </Text>
          <Button
            className={actionButtonClasses.actionButton}
            onClick={() => {
              onResume?.();
              if (typeGame === 'host' || typeGame === 'guest') {
                setScreen('multiplayer');
              }
            }}
          >
            {t('home.checkersResumeContinue')}
          </Button>
          <Button
            className={actionButtonClasses.actionButton}
            onClick={() => {
              onNewGame?.();
              setScreen('menu');
            }}
          >
            {t('home.checkersResumeNew')}
          </Button>
        </div>
      )}

      {screen === 'menu' && (
        <div className={styles.modeCard}>
          <Text className={styles.modeTitle}>{t('home.checkersModeTitle')}</Text>
          <Button className={actionButtonClasses.actionButton} onClick={onSolo}>
            {t('home.checkersModeSolo')}
          </Button>
          <Button className={actionButtonClasses.actionButton} onClick={openMultiplayer}>
            {t('home.checkersModeMultiplayer')}
          </Button>
          <Button className={actionButtonClasses.actionButton} onClick={() => setScreen('computer')}>
            {t('home.checkersModeComputer')}
          </Button>
        </div>
      )}

      {screen === 'multiplayer' && (
        <div className={styles.modeCard}>
          <Text className={styles.modeTitle}>{t('home.checkersModeMultiplayer')}</Text>
          {status === 'idle' && (
            <>
              <Text className={styles.modeMeta}>{t('home.checkersPickColor')}</Text>
              <Button
                className={actionButtonClasses.actionButton}
                onClick={() => onCreateRoom('white')}
              >
                {t('home.checkersSideWhite')}
              </Button>
              <Button
                className={actionButtonClasses.actionButton}
                onClick={() => onCreateRoom('black')}
              >
                {t('home.checkersSideBlack')}
              </Button>
            </>
          )}
          <Text className={styles.modeMeta}>{t(`home.checkersPeerStatus.${status}`)}</Text>
          {roomCode && (
            <>
              <Text className={styles.modeCode}>{t('home.checkersRoomCode', { code: roomCode })}</Text>
              <Button className={actionButtonClasses.actionButton} onClick={copyCode}>
                {t('home.checkersCopyCode')}
              </Button>
            </>
          )}
          <TextInput
            value={joinCode}
            onChange={(event) => setJoinCode(event.currentTarget.value)}
            placeholder={t('home.checkersJoinPlaceholder')}
          />
          <Button
            className={actionButtonClasses.actionButton}
            onClick={() => onJoinRoom(joinCode)}
            disabled={!joinCode.trim()}
          >
            {t('home.checkersJoinRoom')}
          </Button>
          {error && <Text className={styles.modeError}>{error}</Text>}
          <Button className={actionButtonClasses.actionButton} onClick={goBackToMenu}>
            {t('home.checkersModeBack')}
          </Button>
        </div>
      )}

      {screen === 'computer' && (
        <div className={styles.modeCard}>
          <Text className={styles.modeTitle}>{t('home.checkersModeComputer')}</Text>
          <Text className={styles.modeMeta}>{t('home.checkersComputerSoon')}</Text>
          <Button className={actionButtonClasses.actionButton} onClick={() => setScreen('menu')}>
            {t('home.checkersModeBack')}
          </Button>
        </div>
      )}
    </div>
  );
}
