import { z } from 'zod';
import axios from 'axios';

const nodeSchema = z.object({
  id: z.string(),
  online: z.boolean(),
  servers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      state: z.string(),
      loaded: z.boolean(),
    })
  ),
});

export type PanelNode = z.infer<typeof nodeSchema>;
export type RemoteServer = PanelNode['servers'][number];
export type PowerAction = 'start' | 'stop' | 'restart';

const serverPath = (nodeId: string, serverId: string) =>
  `/panel/nodes/${encodeURIComponent(nodeId)}/servers/${encodeURIComponent(serverId)}`;

export async function getPanelNodes(signal: AbortSignal): Promise<PanelNode[]> {
  const { data } = await axios.get('/panel/nodes', { signal });
  // Older SWI2 versions may serve the Client HTML for an unknown endpoint.
  return typeof data === 'string' ? [] : z.array(nodeSchema).parse(data);
}

export async function setRemotePower(nodeId: string, serverId: string, action: PowerAction) {
  await axios.post(`${serverPath(nodeId, serverId)}/power/${action}`);
}

export function openRemoteConsole(nodeId: string, serverId: string) {
  const base = String(import.meta.env.VITE_BACKEND_URL).replace(/\/$/, '');
  const url = new URL(`${base}${serverPath(nodeId, serverId)}/console`, window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return new WebSocket(url);
}
