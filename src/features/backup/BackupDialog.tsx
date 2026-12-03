import { useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../../components/ui/dialog';
import { db } from '../../lib/db';
import type { DraftSaves } from '../../lib/draft-saves';
import { parseBackup, type Backup } from './contract';
import { exportBackup } from './repository';
import { refreshBackupViews, restoreBackup, waitForMutations } from './restore';

export function BackupDialog({ drafts, onRestored }: { drafts: DraftSaves; onRestored: () => void }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [candidate, setCandidate] = useState<Backup>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refreshFailed, setRefreshFailed] = useState(false);

  async function download() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (!(await drafts.flushAll()))
        throw new Error('입력 내용을 저장하지 못했습니다. 초안을 확인한 뒤 다시 시도하세요.');
      await waitForMutations(client);
      const backup = await exportBackup(db);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'daydough-backup.json';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setMessage('백업 파일을 내보냈습니다.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '백업을 내보내지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setCandidate(parseBackup(await file.text()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '백업 파일을 읽지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmRestore() {
    if (!candidate) return;
    setBusy(true);
    setError('');
    try {
      const result = await restoreBackup(db, client, drafts, candidate);
      onRestored();
      setCandidate(undefined);
      setMessage('복원에 성공했습니다.');
      setRefreshFailed(result === 'refresh-failed');
    } catch {
      setError('복원하지 못했습니다. 기존 데이터와 입력 초안을 보존했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function retryRefresh() {
    setBusy(true);
    try {
      await refreshBackupViews(client);
      setRefreshFailed(false);
    } catch {
      setRefreshFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="mt-6 rounded-control px-3 py-2 text-left text-secondary hover:bg-hover"
        onClick={() => setOpen(true)}
      >
        데이터 관리
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (busy) return;
          setOpen(next);
          if (!next) {
            setCandidate(undefined);
            setError('');
            setMessage('');
          }
        }}
      >
        <DialogContent>
          <DialogTitle className="text-base font-semibold">
            {candidate ? '백업 복원 확인' : '데이터 관리'}
          </DialogTitle>
          <DialogDescription className="my-3 text-secondary">
            {candidate
              ? '현재 데이터를 모두 교체합니다. 복원하기 전에 다른 Daydough 탭을 닫아 주세요.'
              : '이 브라우저의 기록을 JSON 파일로 백업하거나 복원합니다.'}
          </DialogDescription>
          {message && (
            <p role="status" className="mb-3">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mb-3">
              {error}
            </p>
          )}
          {refreshFailed && (
            <div className="mb-3">
              <p role="alert">데이터는 복원됐지만 화면을 갱신하지 못했습니다.</p>
              <button
                type="button"
                className="weekly-button"
                disabled={busy}
                onClick={() => void retryRefresh()}
              >
                화면 갱신 다시 시도
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {candidate ? (
              <>
                <button
                  type="button"
                  className="weekly-button"
                  disabled={busy}
                  onClick={() => {
                    setCandidate(undefined);
                    setError('');
                  }}
                >
                  취소
                </button>
                <button
                  type="button"
                  className="weekly-button"
                  disabled={busy}
                  onClick={() => void confirmRestore()}
                >
                  전체 데이터 복원
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="weekly-button"
                  disabled={busy}
                  onClick={() => void download()}
                >
                  JSON 내보내기
                </button>
                <input
                  type="file"
                  aria-label="백업 JSON 파일"
                  accept=".json,application/json"
                  disabled={busy}
                  onChange={(event) => void selectFile(event)}
                />
                <button
                  type="button"
                  className="weekly-button"
                  disabled={busy}
                  onClick={() => {
                    setOpen(false);
                    setMessage('');
                    setError('');
                  }}
                >
                  닫기
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
