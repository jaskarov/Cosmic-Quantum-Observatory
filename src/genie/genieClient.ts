import { GoogleGenAI } from '@google/genai';

export type GenieMoveInput =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface GenieSessionController {
  sendKey: (action: 'key_down' | 'key_up', input: GenieMoveInput) => Promise<void>;
  steerWorld: (text: string) => Promise<boolean>;
  stop: () => Promise<void>;
}

const KEY_CODE_MAP: Record<string, GenieMoveInput> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

export function mapKeyboardCodeToGenieInput(code: string): GenieMoveInput | null {
  return KEY_CODE_MAP[code] ?? null;
}

export async function startGenieWorld(
  videoEl: HTMLVideoElement,
  interactionId: string,
  authToken: string,
  worldPrompt: string,
  onError: (message: string) => void,
  onEnded: () => void,
): Promise<GenieSessionController> {
  const clientAi = new GoogleGenAI({
    apiKey: authToken,
    apiVersion: 'v1beta',
  });

  const session = await clientAi.interactions.connect(interactionId, {
    transport: 'webrtc',
  });
  session.transport.setVideoElement(videoEl);

  let stopped = false;

  const ended = (async () => {
    try {
      for await (const event of session.receive()) {
        if (event.event_type === 'error') {
          onError(event.error?.message ?? 'Genie 4 session error.');
        } else if (event.event_type === 'interaction.completed') {
          onEnded();
        }
      }
    } catch (err) {
      if (!stopped) {
        onError(err instanceof Error ? err.message : String(err));
      }
    }
  })();

  await session.send({
    event_type: 'world_setup',
    world_prompt: { text: worldPrompt },
  });

  const sendKey = async (action: 'key_down' | 'key_up', input: GenieMoveInput) => {
    if (stopped) return;
    await session.send({ event_type: 'user_action', action, input });
  };

  let cooldownUntil = 0;
  const steerWorld = async (text: string): Promise<boolean> => {
    const trimmed = text.trim();
    if (!trimmed || stopped || Date.now() < cooldownUntil) return false;
    cooldownUntil = Date.now() + 2000;
    for (let i = 0; i < 10; i++) {
      if (stopped) break;
      await session.send(trimmed);
      await new Promise((r) => setTimeout(r, 150));
    }
    return true;
  };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    try {
      await session.complete();
      await ended;
    } catch {
      session.detach();
    }
  };

  return { sendKey, steerWorld, stop };
}
