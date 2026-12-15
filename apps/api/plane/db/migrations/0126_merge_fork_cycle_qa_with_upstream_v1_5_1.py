# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Joins the fork's 0122_cycle_completed_at -> 0123_issue_qa_assignee branch with
# upstream's 0122 -> 0125 chain. Both branches start at 0121 and touch unrelated
# tables, so no operations are needed. Do not rename the fork migrations above:
# production has already recorded them as applied.

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("db", "0123_issue_qa_assignee"),
        ("db", "0125_reset_project_deploy_board_identity"),
    ]

    operations = []
