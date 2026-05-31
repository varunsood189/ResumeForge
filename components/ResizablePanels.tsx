"use client";

import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";

type ResizablePanelsProps = {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
};

export default function ResizablePanels({
  left,
  center,
  right,
}: ResizablePanelsProps) {
  return (
    <PanelGroup direction="horizontal" className="h-full">
      <Panel defaultSize={18} minSize={12} maxSize={30}>
        {left}
      </Panel>
      <PanelResizeHandle className="w-1 bg-overleaf-border hover:bg-overleaf-green transition-colors cursor-col-resize" />
      <Panel defaultSize={42} minSize={25}>
        {center}
      </Panel>
      <PanelResizeHandle className="w-1 bg-overleaf-border hover:bg-overleaf-green transition-colors cursor-col-resize" />
      <Panel defaultSize={40} minSize={25}>
        {right}
      </Panel>
    </PanelGroup>
  );
}
