import type { PanelNode, PowerAction, RemoteServer } from 'src/api/panel';

import { toast } from 'sonner';
import { isAxiosError } from 'axios';
import { useState, useEffect } from 'react';

import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import ServerState from 'src/enums/server-state';
import { getPanelNodes, setRemotePower } from 'src/api/panel';

import { ServerStateLabel } from 'src/components/server-state-label';

import { RemoteServerConsole } from './remote-server-console';

const actions: { id: PowerAction; label: string }[] = [
  { id: 'start', label: '起動' },
  { id: 'stop', label: '停止' },
  { id: 'restart', label: '再起動' },
];

export function RemoteServers() {
  const [nodes, setNodes] = useState<PanelNode[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [activeConsole, setActiveConsole] = useState<{
    nodeId: string;
    server: RemoteServer;
  } | null>(null);
  const [pending, setPending] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    const reload = async () => {
      try {
        const result = await getPanelNodes(controller.signal);
        if (controller.signal.aborted) return;
        setNodes(result);
        setUnavailable(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isAxiosError(error) && error.response?.status === 404) {
          setNodes([]);
          return;
        }
        setUnavailable(true);
      }
      timer = setTimeout(reload, 2500);
    };

    reload();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [refresh]);

  const power = async (nodeId: string, serverId: string, action: PowerAction) => {
    const key = JSON.stringify([nodeId, serverId]);
    setPending((current) => [...current, key]);
    try {
      await setRemotePower(nodeId, serverId, action);
    } catch {
      toast.error('サーバー操作を完了できませんでした');
    } finally {
      setPending((current) => current.filter((item) => item !== key));
      setRefresh((current) => current + 1);
    }
  };

  if (!nodes.length) return null;

  return (
    <Stack spacing={2} sx={{ mt: 4 }}>
      <Typography variant="h5">ノードのサーバー</Typography>
      {unavailable && <Typography color="error">ノードの接続状態を取得できません</Typography>}
      {nodes.map((node) => (
        <Card key={node.id}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 3, py: 2 }}>
            <Typography variant="h6">{node.id}</Typography>
            <Chip
              size="small"
              label={node.online && !unavailable ? 'オンライン' : 'オフライン'}
              color={node.online && !unavailable ? 'success' : 'default'}
            />
          </Stack>
          {node.servers.length > 0 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>名前</TableCell>
                    <TableCell>状態</TableCell>
                    <TableCell>操作</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {node.servers.map((server) => {
                    const state = ServerState.valueOf(server.state);
                    const disabled = unavailable || !node.online || !server.loaded;
                    const busy = pending.includes(JSON.stringify([node.id, server.id]));
                    return (
                      <TableRow key={server.id}>
                        <TableCell>{server.name}</TableCell>
                        <TableCell>
                          <ServerStateLabel state={disabled ? ServerState.UNKNOWN : state} />
                        </TableCell>
                        <TableCell>
                          {actions.map(({ id, label }) => (
                            <Button
                              key={id}
                              disabled={
                                disabled ||
                                busy ||
                                (id === 'start' ? state.isRunning : !state.isRunning)
                              }
                              onClick={() => power(node.id, server.id, id)}
                            >
                              {label}
                            </Button>
                          ))}
                          <Button
                            disabled={disabled}
                            onClick={() => setActiveConsole({ nodeId: node.id, server })}
                          >
                            コンソール
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      ))}
      {activeConsole && (
        <RemoteServerConsole
          nodeId={activeConsole.nodeId}
          serverId={activeConsole.server.id}
          name={activeConsole.server.name}
          onClose={() => setActiveConsole(null)}
        />
      )}
    </Stack>
  );
}
