"use client";

import * as React from "react";
import { DotsThreeIcon, HouseIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Reveal } from "cube-motion/react";

import { AddOtherAssetDialog } from "@/components/add-other-asset-dialog";
import { AddAssetSheet } from "@/components/wealth-investments/add-asset-sheet";
import {
  AmountHeader,
  OTHER_ASSET_ICON,
  OTHER_ASSET_LABEL,
  OTHER_ASSET_TONE,
} from "@/components/wealth-investments/shared";
import { EmptyState } from "@/components/finance/empty-state";
import { MetricCard } from "@/components/finance/metric-card";
import { PageHeader, StatStrip } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Button as WlButton,
  CategoryIcon,
  EmptyState as WlEmptyState,
  IconButton,
  ListCard,
  ListRow,
  MobileScreen,
  TopBarTitle,
} from "@/components/mobile/ui";
import { formatINR } from "@/lib/calculations";
import { useAppStore } from "@/lib/store";
import type { OtherAsset } from "@/lib/types";

export default function OtherAssetsPage() {
  const otherAssets = useAppStore((s) => s.otherAssets);
  const deleteOtherAsset = useAppStore((s) => s.deleteOtherAsset);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<OtherAsset | null>(null);
  const [desktopEditing, setDesktopEditing] = React.useState<OtherAsset | null>(null);

  const assets = React.useMemo(() => [...otherAssets].sort((a, b) => b.value - a.value), [otherAssets]);
  const total = assets.reduce((s, a) => s + a.value, 0);
  const hasProperty = assets.some((a) => a.category === "property");

  return (
    <>
      <MobileScreen>
        <TopBarTitle
          title="Other assets"
          backHref="/net-worth"
          action={<IconButton icon={PlusIcon} weight="bold" label="Add asset" onClick={() => setCreateOpen(true)} />}
        />

        <AmountHeader size="m" label="Total value" value={formatINR(total)} meta={<p className="type-caption text-wl-fg-3">Counted in net worth</p>} />

        {assets.length > 0 && (
          <ListCard>
            <Reveal as="div" targets="children" className="flex flex-col">
              {assets.map((a) => (
                <ListRow
                  key={a.id}
                  onClick={() => setEditing(a)}
                  leading={<CategoryIcon icon={OTHER_ASSET_ICON[a.category]} tone={OTHER_ASSET_TONE[a.category]} />}
                  title={a.name}
                  subtitle={OTHER_ASSET_LABEL[a.category]}
                  value={formatINR(a.value)}
                />
              ))}
            </Reveal>
          </ListCard>
        )}

        {!hasProperty && (
          <WlEmptyState
            icon={HouseIcon}
            title="Add property or gold"
            description="Home, land, jewellery or anything else you own that holds value."
          />
        )}

        <WlButton fullWidth leadingIcon={PlusIcon} onClick={() => setCreateOpen(true)}>
          Add asset
        </WlButton>
      </MobileScreen>

      {createOpen && <AddAssetSheet open={createOpen} onOpenChange={setCreateOpen} />}
      {editing && <AddAssetSheet open={!!editing} onOpenChange={(v) => !v && setEditing(null)} editAsset={editing} />}

      <div className="hidden space-y-6 lg:block">
        <PageHeader
          title="Other assets"
          description="Property, vehicles and anything else counted in your net worth"
          actions={
            <AddOtherAssetDialog
              trigger={
                <Button>
                  <PlusIcon /> Add asset
                </Button>
              }
            />
          }
        />

        <StatStrip>
          <MetricCard label="Total value" value={formatINR(total)} size="lg" />
          <MetricCard label="Assets tracked" value={String(assets.length)} size="lg" />
        </StatStrip>

        <Card className="gap-0 py-0">
          <CardHeader className="py-5">
            <CardTitle className="text-base font-semibold">Your assets</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {assets.length === 0 ? (
              <EmptyState
                icon={HouseIcon}
                title="No other assets yet"
                description="Home, land, jewellery or anything else you own that holds value."
                action={<AddOtherAssetDialog />}
              />
            ) : (
              <ul className="divide-y divide-border">
                {assets.map((a) => {
                  const Icon = OTHER_ASSET_ICON[a.category];
                  return (
                    <li key={a.id} className="flex items-center gap-3 px-6 py-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                        <Icon className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{OTHER_ASSET_LABEL[a.category]}</p>
                      </div>
                      <span className="font-semibold tabular-nums">{formatINR(a.value)}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-9" aria-label={`Actions for ${a.name}`}>
                            <DotsThreeIcon className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDesktopEditing(a)}>
                            <PencilSimpleIcon /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => {
                              deleteOtherAsset(a.id);
                              toast.success("Asset removed");
                            }}
                          >
                            <TrashIcon /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {desktopEditing && (
          <AddOtherAssetDialog
            trigger={null}
            editAsset={desktopEditing}
            open={!!desktopEditing}
            onOpenChange={(v) => !v && setDesktopEditing(null)}
          />
        )}
      </div>
    </>
  );
}
