/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";

import { useTranslation } from "@plane/i18n";
import { DeleteOutline, DownloadOutline, MoreHorizontalOutline, PlayOutline } from "@makeplane/propel/icons";
import { Tooltip } from "@makeplane/propel/components/tooltip";
import type { TIssueServiceType } from "@plane/types";
import { EIssueServiceType } from "@plane/types";
// ui
import { Icon } from "@makeplane/propel/components/icon";
import { IconButton } from "@makeplane/propel/components/icon-button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@makeplane/propel/components/menu";
import { convertBytesToSize, getFileExtension, getFileName, getFileURL, renderFormattedDate } from "@plane/utils";
// components
//
import { ButtonAvatars } from "@/components/dropdowns/member/avatar";
import { getFileIcon } from "@/components/icons";
// helpers
// hooks
import { useIssueDetail } from "@/hooks/store/use-issue-detail";
import { useMember } from "@/hooks/store/use-member";
import { usePlatformOS } from "@/hooks/use-platform-os";
// local
import { isImageFile, isPreviewableFile, isVideoFile } from "./attachment-preview";

type TIssueAttachmentsListItem = {
  attachmentId: string;
  disabled?: boolean;
  issueServiceType?: TIssueServiceType;
  onPreview?: (attachmentId: string) => void;
};

export const IssueAttachmentsListItem = observer(function IssueAttachmentsListItem(props: TIssueAttachmentsListItem) {
  const { t } = useTranslation();
  // props
  const { attachmentId, disabled, issueServiceType = EIssueServiceType.ISSUES, onPreview } = props;
  // store hooks
  const { getUserDetails } = useMember();
  const {
    attachment: { getAttachmentById },
    toggleDeleteAttachmentModal,
  } = useIssueDetail(issueServiceType);
  // derived values
  const attachment = attachmentId ? getAttachmentById(attachmentId) : undefined;
  const fileName = getFileName(attachment?.attributes.name ?? "");
  const fileExtension = getFileExtension(attachment?.attributes.name ?? "");
  const fileIcon = getFileIcon(fileExtension, 18);
  const fileURL = getFileURL(attachment?.asset_url ?? "");
  const canPreview = isPreviewableFile(fileExtension);
  const isImage = isImageFile(fileExtension);
  const isVideo = isVideoFile(fileExtension);
  const downloadURL = fileURL ? `${fileURL}${fileURL.includes("?") ? "&" : "?"}download=true` : undefined;
  // hooks
  const { isMobile } = usePlatformOS();

  if (!attachment) return <></>;

  const handleDownload = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (downloadURL) window.open(downloadURL, "_blank", "noopener,noreferrer");
  };

  const renderFileIndicator = () => {
    if (isImage && fileURL)
      return <img src={fileURL} alt={fileName} className="size-7 shrink-0 rounded-sm object-cover" />;
    if (isVideo)
      return (
        <div className="relative flex items-center justify-center">
          {fileIcon}
          <PlayOutline className="absolute size-2.5 text-secondary" />
        </div>
      );
    return <div className="flex items-center gap-3">{fileIcon}</div>;
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (canPreview && onPreview) onPreview(attachmentId);
          else window.open(fileURL, "_blank", "noopener,noreferrer");
        }}
      >
        <div className="group flex h-11 items-center justify-between gap-3 pr-2 pl-3 hover:bg-surface-2">
          <div className="flex items-center gap-3 truncate text-body-xs-regular">
            {renderFileIndicator()}
            <Tooltip label={`${fileName}.${fileExtension}`} layout="stacked" disabled={isMobile}>
              <p className="truncate font-medium text-secondary">{`${fileName}.${fileExtension}`}</p>
            </Tooltip>
            <span className="flex size-1.5 rounded-full bg-layer-1" />
            <span className="shrink-0 text-placeholder">{convertBytesToSize(attachment.attributes.size)}</span>
          </div>

          <div className="flex items-center gap-3">
            {attachment?.created_by && (
              <>
                <Tooltip
                  label={`${
                    getUserDetails(attachment?.created_by)?.display_name ?? ""
                  } uploaded on ${renderFormattedDate(attachment.updated_at)}`}
                  layout="stacked"
                  disabled={isMobile}
                >
                  <div className="flex items-center justify-center">
                    <ButtonAvatars showTooltip userIds={attachment?.created_by} />
                  </div>
                </Tooltip>
              </>
            )}

            <span className="hidden group-hover:flex">
              <IconButton
                variant="ghost"
                size="sm"
                aria-label={t("common.actions.download")}
                showTooltip={!isMobile}
                onClick={handleDownload}
                icon={<Icon icon={DownloadOutline} />}
              />
            </span>

            {/* The whole row is a button that opens the attachment, so the menu's own
                activation must not reach it. */}
            <div
              role="presentation"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") e.stopPropagation();
              }}
            >
              <Menu>
                {/* Icon-only trigger, so it needs an explicit accessible name. */}
                <MenuTrigger
                  render={
                    <IconButton
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      aria-label={t("aria_labels.common.more_actions")}
                      icon={<Icon icon={MoreHorizontalOutline} />}
                    />
                  }
                />
                <MenuContent side="bottom" align="end">
                  <MenuItem
                    icon={<Icon icon={DeleteOutline} />}
                    label={t("common.actions.delete")}
                    onClick={() => {
                      toggleDeleteAttachmentModal(attachmentId);
                    }}
                  />
                </MenuContent>
              </Menu>
            </div>
          </div>
        </div>
      </button>
    </>
  );
});
