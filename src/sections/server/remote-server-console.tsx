import '@xterm/xterm/css/xterm.css';

import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { openRemoteConsole } from 'src/api/panel';

type Props = {
  nodeId: string;
  serverId: string;
  name: string;
  onClose: () => void;
};

export function RemoteServerConsole({ nodeId, serverId, name, onClose }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('接続中…');

  useEffect(() => {
    if (!open || !container.current) return undefined;

    const terminal = new Terminal({ cursorBlink: true, scrollback: 3000 });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(container.current);
    fit.fit();
    const resize = new ResizeObserver(() => fit.fit());
    resize.observe(container.current);

    setNotice('接続中…');
    const socket = openRemoteConsole(nodeId, serverId);
    socket.onopen = () => {
      setNotice('');
      terminal.focus();
    };
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'output') terminal.write(message.data);
      if (message.type === 'error') setNotice(message.data);
    };
    socket.onclose = () => setNotice('接続が切れました。コンソールを開き直してください。');

    const input = terminal.onData((data) => {
      if (socket.readyState === WebSocket.OPEN && data.length <= 4096) {
        setNotice('');
        socket.send(JSON.stringify({ data }));
      }
    });

    return () => {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.close();
      input.dispose();
      resize.disconnect();
      terminal.dispose();
    };
  }, [open, nodeId, serverId]);

  return (
    <Dialog
      open
      fullWidth
      maxWidth="lg"
      onClose={onClose}
      TransitionProps={{ onEntered: () => setOpen(true) }}
    >
      <DialogTitle>
        {name}（{nodeId}）
      </DialogTitle>
      <DialogContent>
        {notice && (
          <Alert severity="info" sx={{ mb: 1 }}>
            {notice}
          </Alert>
        )}
        <Box ref={container} sx={{ height: '55vh', bgcolor: '#000' }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>閉じる</Button>
      </DialogActions>
    </Dialog>
  );
}
