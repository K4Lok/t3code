import type { ReactNode } from "react";
import type { MediaActionsSource } from "../../lib/mediaActionsSource";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vite-plus/test";

const { harness, stub } = vi.hoisted(() => ({
  harness: {
    appBars: [] as Array<{ menus?: Array<{ items: Array<{ id: string }> }> }>,
    mediaSource: undefined as MediaActionsSource | undefined,
    fileExists: undefined as boolean | undefined,
  },
  stub: () => null,
}));

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
vi.mock("react-native-svg", () => ({
  default: stub,
  Defs: stub,
  LinearGradient: stub,
  Rect: stub,
  Stop: stub,
}));
vi.mock("@react-navigation/native", () => ({
  StackActions: { replace: () => ({}), push: () => ({}) },
  useNavigation: () => ({ canGoBack: () => true, goBack: () => {}, dispatch: () => {} }),
  usePreventRemove: () => {},
}));
vi.mock("@effect/atom-react", () => ({ useAtomValue: () => ({ _tag: "Initial" }) }));
vi.mock("@t3tools/client-runtime/state/filesystem", () => ({
  resolveFilesystemReadAccess: () => ({ canReadFiles: true, isPending: false, error: null }),
}));
vi.mock("../../state/session", () => ({
  environmentSession: { sessionStateAtom: () => "session" },
}));
vi.mock("../../state/query", () => ({
  useEnvironmentQuery: (atom: unknown) =>
    atom === "metadata"
      ? { data: { kind: "file" }, error: null, isSuccess: true, failure: null }
      : atom === "read"
        ? {
            data: { contents: "", truncated: false, exists: harness.fileExists },
            error: null,
            isSuccess: true,
            failure: null,
          }
        : { data: null, error: null, isSuccess: false, failure: null, refresh: async () => {} },
}));
vi.mock("../../state/presentation", () => ({
  useEnvironmentPresentation: () => ({ isReady: true, presentation: null }),
}));
vi.mock("../../state/projects", () => ({
  projectEnvironment: { fileMetadata: () => "metadata", readFile: () => "read" },
}));
vi.mock("../../state/use-thread-selection", () => ({
  useThreadSelection: () => ({
    selectedThread: { environmentId: "env" },
    selectedThreadProject: { title: "App", workspaceRoot: "/repo" },
  }),
}));
vi.mock("../../state/use-selected-thread-worktree", () => ({
  useSelectedThreadWorktree: () => ({ selectedThreadCwd: "/repo" }),
}));
vi.mock("../../state/assets", () => ({ useFreshAssetUrl: () => ({ _tag: "Initial" }) }));
vi.mock("../../state/mediaActions", () => ({
  useMediaActions: (source: MediaActionsSource | undefined) => {
    harness.mediaSource = source;
    return { actions: source ? [{ id: "save", title: "Save or share", run: () => {} }] : [] };
  },
}));
vi.mock("../layout/AdaptiveWorkspaceLayout", () => ({
  Inspector: stub,
  useAdaptiveWorkspaceLayout: () => ({ toggleAuxiliaryPane: () => {} }),
  useWorkspacePaneState: () => ({
    fileInspector: { supported: false },
    panes: { auxiliaryPaneVisible: false },
  }),
}));
vi.mock("../settings/appearance/AppearancePreferencesProvider", () => ({
  useAppearancePreferences: () => ({
    appearance: { codeWordBreak: false },
    setCodeWordBreak: () => {},
    themeAppearance: "dark",
  }),
}));
vi.mock("../threads/ThreadRouteScreen", () => ({ ThreadRouteScreen: stub }));
vi.mock("./workspaceFileAssetUrl", () => ({
  useWorkspaceFileAssetUrlState: (input: { relativePath: string | null }) =>
    input.relativePath === null
      ? { _tag: "Initial", resource: null, refresh: async () => null }
      : {
          _tag: "Success",
          url: `https://env.test/api/assets/token/${encodeURIComponent(input.relativePath)}`,
          resource: { _tag: "media-file", threadId: "thread", path: input.relativePath },
          refresh: async () => null,
        },
}));
vi.mock("./useFullFileText", () => ({
  MOBILE_FULL_FILE_MAX_BYTES: 1,
  useFullFileText: () => null,
}));
vi.mock("./useFileTreeEntries", () => ({ useFileTreeEntries: () => ({ refresh: () => {} }) }));
vi.mock("../../components/ui/AppBar", () => ({
  AppBar: (props: (typeof harness.appBars)[number]) => {
    harness.appBars.push(props);
    return null;
  },
}));
vi.mock("../../components/ui/useBarInset", () => ({ useContentTopInset: () => 0 }));
vi.mock("../../components/ui/EmptyState", () => ({ EmptyState: stub }));
vi.mock("../../components/ui/FilePreviewModal", () => ({ FilePreviewModal: stub }));
vi.mock("../../components/LoadingScreen", () => ({ LoadingScreen: stub }));
vi.mock("../../lib/attachmentDocument", () => ({
  attachmentTextAtom: () => null,
  noAttachmentText: null,
}));
vi.mock("../../lib/copyTextWithHaptic", () => ({ copyTextWithHaptic: () => {} }));
vi.mock("./DelimitedFilePreview", () => ({ DelimitedFilePreview: stub }));
vi.mock("./AudioFilePreview", () => ({ AudioFilePreview: stub }));
vi.mock("./EpubFilePreview", () => ({ EpubFilePreview: stub }));
vi.mock("./FilePreviewFeedback", () => ({ FilePreviewLoading: stub, FilePreviewNotice: stub }));
vi.mock("./FileMarkdownPreview", () => ({ FileMarkdownPreview: stub }));
vi.mock("./FileTreeBrowser", () => ({ FileTreeBrowser: stub }));
vi.mock("./preload-workspace-file", () => ({ preloadWorkspaceFileContents: () => {} }));
vi.mock("./SourceFileSurface", () => ({ SourceFileSurface: stub }));
vi.mock("./WorkspaceFileImagePreview", () => ({ WorkspaceFileImagePreview: stub }));
vi.mock("./WorkspaceFilePreviewError", () => ({ WorkspaceFilePreviewError: stub }));
vi.mock("./WorkspaceFileVideoPreview", () => ({ WorkspaceFileVideoPreview: stub }));
vi.mock("./WorkspaceFileWebPreview", () => ({ WorkspaceFileWebPreview: stub }));

import { ThreadFileScreen } from "./ThreadFilesRouteScreen";

function fileMenuIds(path: readonly string[], options: { draft?: boolean; exists?: boolean } = {}) {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  harness.appBars.length = 0;
  harness.fileExists = options.exists;
  try {
    const route = {
      params: {
        environmentId: "env",
        ...(options.draft ? { cwd: "/repo" } : { threadId: "thread" }),
        path: [...path],
      },
    };
    const props = { route } as unknown as Parameters<typeof ThreadFileScreen>[0];
    act(() => root.render(<ThreadFileScreen {...props} />));
    return harness.appBars.at(-1)?.menus?.[0]?.items.map((item) => item.id) ?? [];
  } finally {
    act(() => root.unmount());
    container.remove();
  }
}

it("offers Open PDF for a workspace PDF with # in its name", () => {
  expect(fileMenuIds(["docs", "Invoice #42.pdf"])).toContain("open-pdf");
});

it("shares the original text file with its literal filename and keeps the copy actions", () => {
  expect(fileMenuIds(["docs", "Notes #42.TXT"])).toEqual(
    expect.arrayContaining(["save", "copy-path", "copy-contents"]),
  );
  expect(harness.mediaSource).toMatchObject({
    name: "Notes #42.TXT",
    mimeType: "text/plain",
    resource: {
      _tag: "media-file",
      threadId: "thread",
      path: "/repo/docs/Notes #42.TXT",
      disposition: "attachment",
    },
  });
});

it("shares text files opened from a new task", () => {
  expect(fileMenuIds(["notes.txt"], { draft: true })).toContain("save");
  expect(harness.mediaSource).toMatchObject({
    resource: {
      _tag: "draft-workspace-file",
      cwd: "/repo",
      path: "notes.txt",
      disposition: "attachment",
    },
  });
});

it("does not offer to share a missing text file", () => {
  expect(fileMenuIds(["missing.txt"], { exists: false })).not.toContain("save");
});
