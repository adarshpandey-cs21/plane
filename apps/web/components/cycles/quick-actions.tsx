/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import { observer } from "mobx-react";
import { MoreHorizontalOutline } from "@makeplane/propel/icons";
// ui
import { EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { IconButton } from "@makeplane/propel/components/icon-button";
import type { IconButtonSize } from "@makeplane/propel/components/icon-button";
import { Icon } from "@makeplane/propel/components/icon";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@makeplane/propel/components/menu";
import { setToast } from "@plane/blocks/toast";
import type { TContextMenuItem } from "@plane/blocks/context-menu";
import { ContextMenu, getRenderableItems, resolveItemVariant } from "@plane/blocks/context-menu";
import { ConfirmDialog } from "@plane/blocks/dialog";
import { copyUrlToClipboard } from "@plane/utils";
// hooks
import { useCycleMenuItems } from "@/components/common/quick-actions-helper";
import { useCycle } from "@/hooks/store/use-cycle";
import { useUserPermissions } from "@/hooks/store/user";
import { useAppRouter } from "@/hooks/use-app-router";
// local imports
import { ArchiveCycleModal } from "./archived-cycles/modal";
import { CycleDeleteModal } from "./delete-modal";
import { CycleCreateUpdateModal } from "./modal";

type Props = {
  parentRef: React.RefObject<HTMLElement | null>;
  cycleId: string;
  projectId: string;
  workspaceSlug: string;
  customClassName?: string;
  size?: IconButtonSize;
};

export const CycleQuickActions = observer(function CycleQuickActions(props: Props) {
  const { parentRef, cycleId, projectId, workspaceSlug, customClassName, size = "md" } = props;
  // router
  const router = useAppRouter();
  // states
  const [updateModal, setUpdateModal] = useState(false);
  const [archiveCycleModal, setArchiveCycleModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [completeModal, setCompleteModal] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  // store hooks
  const { allowPermissions } = useUserPermissions();
  const { getCycleById, completeCycle, revertCycleCompletion, startCycle, restoreCycle } = useCycle();
  const { t } = useTranslation();
  // derived values
  const cycleDetails = getCycleById(cycleId);
  // auth
  const isEditingAllowed = allowPermissions(
    [EUserPermissions.ADMIN, EUserPermissions.MEMBER],
    EUserPermissionsLevel.PROJECT,
    workspaceSlug,
    projectId
  );
  const isAdmin = allowPermissions([EUserPermissions.ADMIN], EUserPermissionsLevel.PROJECT, workspaceSlug, projectId);

  const cycleLink = `${workspaceSlug}/projects/${projectId}/cycles/${cycleId}`;
  const handleCopyText = () =>
    copyUrlToClipboard(cycleLink).then(() =>
      setToast({
        type: "success",
        title: t("common.link_copied"),
        message: t("common.link_copied_to_clipboard"),
      })
    );
  const handleOpenInNewTab = () => window.open(`/${cycleLink}`, "_blank");

  const handleConfirmComplete = async () => {
    setIsCompleting(true);
    await completeCycle(workspaceSlug, projectId, cycleId)
      .then(() => {
        setToast({
          type: "success",
          title: "Cycle completed",
          message: "The cycle has been marked as completed.",
        });
        return setCompleteModal(false);
      })
      .catch(() =>
        setToast({
          type: "error",
          title: "Failed to complete cycle",
          message: "Something went wrong. Please try again.",
        })
      )
      .finally(() => setIsCompleting(false));
  };

  const handleRevertCompletion = async () =>
    await revertCycleCompletion(workspaceSlug, projectId, cycleId)
      .then(() =>
        setToast({
          type: "success",
          title: "Completion reverted",
          message: "The cycle has been moved back to active.",
        })
      )
      .catch(() =>
        setToast({
          type: "error",
          title: "Failed to revert completion",
          message: "Something went wrong. Please try again.",
        })
      );

  const handleStartCycle = async () =>
    await startCycle(workspaceSlug, projectId, cycleId)
      .then(() =>
        setToast({
          type: "success",
          title: "Cycle started",
          message: "The cycle is now active.",
        })
      )
      .catch((err) =>
        setToast({
          type: "error",
          title: "Failed to start cycle",
          message: err?.error ?? "Something went wrong. Please try again.",
        })
      );

  const handleRestoreCycle = async () =>
    await restoreCycle(workspaceSlug, projectId, cycleId)
      .then(() => {
        setToast({
          type: "success",
          title: t("project_cycles.action.restore.success.title"),
          message: t("project_cycles.action.restore.success.description"),
        });
        return router.push(`/${workspaceSlug}/projects/${projectId}/archives/cycles`);
      })
      .catch(() =>
        setToast({
          type: "error",
          title: t("project_cycles.action.restore.failed.title"),
          message: t("project_cycles.action.restore.failed.description"),
        })
      );

  const menuResult = useCycleMenuItems({
    cycleDetails: cycleDetails ?? undefined,
    workspaceSlug,
    projectId,
    cycleId,
    isEditingAllowed,
    isAdmin,
    handleEdit: () => setUpdateModal(true),
    handleMarkCompleted: () => setCompleteModal(true),
    handleRevertCompletion,
    handleStartCycle,
    handleArchive: () => setArchiveCycleModal(true),
    handleRestore: handleRestoreCycle,
    handleDelete: () => setDeleteModal(true),
    handleCopyLink: handleCopyText,
    handleOpenInNewTab,
  });

  const MENU_ITEMS: TContextMenuItem[] = Array.isArray(menuResult) ? menuResult : menuResult.items;
  const additionalModals = Array.isArray(menuResult) ? null : menuResult.modals;

  const CONTEXT_MENU_ITEMS = MENU_ITEMS.map(function CONTEXT_MENU_ITEMS(item) {
    return {
      ...item,
      action: () => {
        item.action();
      },
    };
  });

  return (
    <>
      {cycleDetails && (
        <div className="fixed">
          <CycleCreateUpdateModal
            data={cycleDetails}
            isOpen={updateModal}
            handleClose={() => setUpdateModal(false)}
            workspaceSlug={workspaceSlug}
            projectId={projectId}
          />
          <ArchiveCycleModal
            workspaceSlug={workspaceSlug}
            projectId={projectId}
            cycleId={cycleId}
            isOpen={archiveCycleModal}
            handleClose={() => setArchiveCycleModal(false)}
          />
          <CycleDeleteModal
            cycle={cycleDetails}
            isOpen={deleteModal}
            handleClose={() => setDeleteModal(false)}
            workspaceSlug={workspaceSlug}
            projectId={projectId}
          />
          <ConfirmDialog
            isOpen={completeModal}
            handleClose={() => setCompleteModal(false)}
            handleSubmit={handleConfirmComplete}
            isSubmitting={isCompleting}
            variant="primary"
            title="Complete cycle"
            content={`Are you sure you want to mark ${cycleDetails.name} as completed? This will move the cycle to the completed section.`}
            primaryButtonText={{ loading: "Completing", default: "Complete" }}
            secondaryButtonText="Cancel"
          />
          {additionalModals}
        </div>
      )}
      <ContextMenu parentRef={parentRef} items={CONTEXT_MENU_ITEMS} />
      {/* propel: the trigger takes no className — the caller's box classes ride on the wrapper */}
      <span className={customClassName}>
        <Menu>
          <MenuTrigger
            render={
              <IconButton
                variant="ghost"
                size={size}
                icon={<Icon icon={MoreHorizontalOutline} />}
                aria-label={t("common.options")}
                // the legacy menu root swallowed clicks so list rows / links around it never navigated
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") e.stopPropagation();
                }}
              />
            }
          />
          <MenuContent side="bottom" align="end">
            {getRenderableItems(MENU_ITEMS).map((item) => (
              <MenuItem
                key={item.key}
                variant={resolveItemVariant(item)}
                icon={item.icon ? <Icon icon={item.icon} /> : undefined}
                label={item.title ?? ""}
                description={item.description}
                disabled={item.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  item.action();
                }}
              />
            ))}
          </MenuContent>
        </Menu>
      </span>
    </>
  );
});
