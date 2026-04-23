import { useMemo } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPlayerStatus } from '@/entities/player/model/player.selectors';
import { cn } from '@/shared/lib/cn';
import { selectAmbientTrack } from '@/widgets/ambient/model/ambient.selectors';
import { PageAudioAmbient } from '@/widgets/ambient/ui/PageAudioAmbient';

export type AmbientRenderProfile = 'track' | 'media' | 'general' | 'utility';

interface GlobalAmbientLayerProps {
  profile: AmbientRenderProfile;
  accentRgb: [number, number, number];
  softRgb: [number, number, number];
}

export const GlobalAmbientLayer = ({ profile, accentRgb, softRgb }: GlobalAmbientLayerProps) => {
  const playerStatus = useAppSelector(selectPlayerStatus);
  const trackAmbient = useAppSelector(selectAmbientTrack);

  const resolvedAmbient = useMemo(() => {
    if (profile === 'track' && trackAmbient) {
      return {
        accentRgb: trackAmbient.accentRgb,
        softRgb: trackAmbient.softRgb,
        isPlaying: trackAmbient.isPlaying,
      };
    }

    return {
      accentRgb,
      softRgb,
      isPlaying: playerStatus === 'playing',
    };
  }, [accentRgb, playerStatus, profile, softRgb, trackAmbient]);

  return (
    <div className={cn('global-ambient-layer', `global-ambient-layer--${profile}`)} aria-hidden='true'>
      <PageAudioAmbient
        className='global-ambient-layer__renderer'
        isPlaying={resolvedAmbient.isPlaying}
        accentRgb={resolvedAmbient.accentRgb}
        softRgb={resolvedAmbient.softRgb}
      />
    </div>
  );
};
