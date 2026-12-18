import type { JsonEditorProps } from '@/components/JsonEditor';
import { DEFAULT_MONACO_OPTIONS } from '@/constants';
import type { EditorProps, OnMount } from '@monaco-editor/react';
import { Skeleton } from '@mui/material';
import type { editor } from 'monaco-editor';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { parseJsonDocument } from '@/utils/parseJsonDocuments';
import { useAsyncToast } from './useAsyncToast';
import { useDialog } from './useDialog';
import { useUpdateDocument } from './useUpdateDocument';

const JsonEditor = lazy(() => import('../components/JsonEditor'));

interface UseDocumentEditorDialogProps {
  initialOptions?: EditorProps['options'];
}

export const useDocumentEditorDialog = (
  props?: UseDocumentEditorDialogProps,
) => {
  const { initialOptions = DEFAULT_MONACO_OPTIONS } = props || {};

  const editorRef = useRef<editor.IStandaloneCodeEditor>(null);
  const toast = useAsyncToast();
  const dialog = useDialog();

  const [options, setOptions] =
    useState<EditorProps['options']>(initialOptions);
  const [markers, setMarkers] = useState<editor.IMarker[]>([]);

  const mutation = useUpdateDocument({
    onSuccess: () => {
      setOptions((o) => ({ ...o, readOnly: false }));
    },
    onMutate: (vars) => {
      setOptions((o) => ({ ...o, readOnly: true }));
      return vars;
    },
    onError: () => {
      setOptions((o) => ({ ...o, readOnly: false }));
    },
  });

  useEffect(() => {
    dialog.setDisabled(Boolean(markers.length));
  }, [markers]);

  const handleEditorDidMount: OnMount = useCallback((editor) => {
    editorRef.current = editor;
  }, []);

  const handleSave = useCallback(
    async ({
      collectionId,
      docId,
    }: {
      collectionId: string;
      docId: string;
    }) => {
      const value = editorRef.current?.getValue();
      if (!value) return;

      // Parse instead of trusting `markers`: this callback is captured by the
      // dialog's onSubmit when it opens, so `markers` here is stale.
      const result = parseJsonDocument(value);
      if (!result.ok) {
        toast.warn(result.error, { id: 'monaco-validation' });
        return;
      }
      mutation.mutate({ collectionId, docId, updates: result.value });
    },
    [mutation.mutate, toast],
  );

  return useCallback(
    ({
      collectionId,
      docId,
      value,
      title,
    }: {
      collectionId: string;
      docId: string;
      value: string;
      title: string;
    }) => {
      dialog.prompt({
        title,
        variant: 'danger',
        catchOnCancel: false,
        onSubmit: () => {
          handleSave({ collectionId, docId });
        },
        onCancel: () => {
          dialog.handleClose();
        },
        content: ((props?: JsonEditorProps) => {
          return (
            <Suspense
              fallback={
                <Skeleton variant='rounded' height={'calc(100% - 12px)'} />
              }
            >
              <JsonEditor
                height='calc(100% - 12px)'
                options={options}
                onMount={handleEditorDidMount}
                {...(props || {})}
                value={value}
                onValidate={(m) => {
                  setMarkers(m);
                }}
              />
            </Suspense>
          );
        })(),
        slotProps: {
          content: {
            options,
            sx: { height: '75vh' },
          },
          dialog: {
            maxWidth: 'md',
            fullWidth: true,
          },
          cancelButton: {
            disabled: mutation.isPending,
            children: 'cancel',
          },
          acceptButton: {
            disabled: Boolean(markers.length),
            loading: mutation.isPending,
            children: 'Save',
          },
        },
      });
    },
    [
      dialog.prompt,
      dialog.handleClose,
      dialog.handleAccept,
      markers,
      mutation.isPending,
      handleEditorDidMount,
      handleSave,
      options,
    ],
  );
};
