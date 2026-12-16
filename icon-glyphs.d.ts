/**
 * @license
 * The animated icon set is adapted from AnimateIcons
 * (https://github.com/avijit07x/animateicons, commit 5ae3ff16c57c), whose
 * Lucide icons draw on Lucide (https://github.com/lucide-icons/lucide),
 * partly derived from Feather (https://github.com/feathericons/feather).
 * The geometry is copied; the motion is rewritten as the icon motion
 * grammar (icon-motion.ts).
 *
 * AnimateIcons — MIT License
 * Copyright (c) 2025 Avijit Dey
 *
 * Feather — MIT License
 * Copyright (c) 2013-present Cole Bemis
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * Lucide — ISC License
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
import { type IconMotion } from "./icon-motion.js";
export interface IconNodeBase<Id extends string = string> {
    /** The part's motion; none for a part that holds still. */
    readonly motion?: IconMotion;
    /** A stable name a host addresses the part by (`IconPaintOptions.parts`);
     *  the ids of an icon are its `IconPartId`. */
    readonly id?: Id;
}
/** SVG path data on the 24-unit grid. */
export interface IconPathNode<Id extends string = string> extends IconNodeBase<Id> {
    readonly kind: "path";
    readonly d: string;
}
/** A circle; `fill` also fills it in the stroke's color (a dot). */
export interface IconCircleNode<Id extends string = string> extends IconNodeBase<Id> {
    readonly kind: "circle";
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
    readonly fill: boolean;
}
export interface IconRectNode<Id extends string = string> extends IconNodeBase<Id> {
    readonly kind: "rect";
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly rx?: number;
    readonly ry?: number;
}
/** Parts that move together (and may each move on their own too). */
export interface IconGroupNode<Id extends string = string> extends IconNodeBase<Id> {
    readonly kind: "group";
    readonly children: readonly IconNode[];
}
export type IconNode<Id extends string = string> = IconPathNode<Id> | IconCircleNode<Id> | IconRectNode<Id> | IconGroupNode<Id>;
/** An icon: its parts in paint order, and the ids a host may address. */
export type IconGlyph<Id extends string = string> = readonly IconNode<Id>[];
/**
 * Every shared icon: its parts on the 24-unit grid, each moving part with
 * its verb (`icon-motion.ts`). The keys are the icon names; the Lucide name
 * a glyph was copied from follows in a comment where it differs.
 */
declare const GLYPHS: {
    activity: IconPathNode<string>[];
    add: IconPathNode<string>[];
    arrowDown: IconGroupNode<string>[];
    arrowUp: IconGroupNode<string>[];
    bin: (IconGroupNode<"lid"> | IconPathNode<"body">)[];
    bluetooth: IconPathNode<string>[];
    box: IconGroupNode<string>[];
    bug: IconGroupNode<string>[];
    catalog: IconPathNode<string>[];
    check: IconGroupNode<string>[];
    checkSquare: (IconPathNode<string> | IconRectNode<string>)[];
    close: IconGroupNode<string>[];
    container: (IconPathNode<string> | IconRectNode<string>)[];
    copy: (IconPathNode<string> | IconRectNode<string>)[];
    delete: (IconGroupNode<string> | IconPathNode<string>)[];
    desktop: (IconPathNode<string> | IconRectNode<string>)[];
    down: IconPathNode<string>[];
    download: (IconGroupNode<string> | IconPathNode<string>)[];
    dropZone: (IconGroupNode<string> | IconPathNode<string>)[];
    edit: IconGroupNode<string>[];
    error: (IconCircleNode<string> | IconGroupNode<string>)[];
    externalLink: (IconGroupNode<string> | IconPathNode<string>)[];
    eye: IconGroupNode<string>[];
    eyeOff: (IconGroupNode<string> | IconPathNode<string>)[];
    file: IconGroupNode<string>[];
    film: (IconGroupNode<string> | IconPathNode<string> | IconRectNode<string>)[];
    filter: IconPathNode<string>[];
    filterX: (IconGroupNode<string> | IconPathNode<string>)[];
    flask: IconGroupNode<string>[];
    folder: IconPathNode<string>[];
    folderOpen: IconPathNode<string>[];
    hostRestDirect: IconRectNode<string>[];
    hostRestPreview: IconRectNode<string>[];
    hostRestHidden: IconRectNode<string>[];
    hostOpenNone: (IconPathNode<string> | IconRectNode<string>)[];
    hostOpenEnter: (IconPathNode<string> | IconRectNode<string>)[];
    hostOpenInPlace: (IconPathNode<string> | IconRectNode<string>)[];
    hostOpenWindow: (IconCircleNode<string> | IconPathNode<string> | IconRectNode<string>)[];
    gauge: IconPathNode<string>[];
    headphones: IconGroupNode<string>[];
    history: IconPathNode<string>[];
    image: (IconCircleNode<string> | IconPathNode<string> | IconRectNode<string>)[];
    imageOff: (IconGroupNode<string> | IconPathNode<string>)[];
    info: (IconCircleNode<string> | IconPathNode<string>)[];
    keyboard: (IconPathNode<string> | IconRectNode<string>)[];
    layout: IconRectNode<string>[];
    left: IconPathNode<string>[];
    link: IconPathNode<string>[];
    loading: IconPathNode<string>[];
    lock: IconGroupNode<string>[];
    log: IconGroupNode<string>[];
    maximize: IconGroupNode<string>[];
    memory: (IconPathNode<string> | IconRectNode<string>)[];
    minimize: IconGroupNode<string>[];
    more: IconCircleNode<string>[];
    mouse: (IconPathNode<string> | IconRectNode<string>)[];
    music: IconGroupNode<string>[];
    orbit: (IconCircleNode<string> | IconGroupNode<string>)[];
    palette: IconGroupNode<string>[];
    paste: (IconGroupNode<string> | IconPathNode<string> | IconRectNode<string>)[];
    pause: IconRectNode<string>[];
    phone: IconGroupNode<string>[];
    pin: IconGroupNode<string>[];
    play: IconPathNode<string>[];
    pointerClick: IconPathNode<string>[];
    puzzle: IconPathNode<string>[];
    redo: IconGroupNode<string>[];
    refresh: IconGroupNode<string>[];
    repeat: IconGroupNode<string>[];
    repeatOne: (IconGroupNode<string> | IconPathNode<string>)[];
    reset: IconGroupNode<string>[];
    right: IconPathNode<string>[];
    save: IconPathNode<string>[];
    search: IconGroupNode<string>[];
    settings: (IconCircleNode<string> | IconPathNode<string>)[];
    shapes: (IconCircleNode<string> | IconPathNode<string> | IconRectNode<string>)[];
    shield: IconGroupNode<string>[];
    shuffle: IconPathNode<string>[];
    skipBack: IconPathNode<string>[];
    skipForward: IconPathNode<string>[];
    slashRight: IconPathNode<string>[];
    stop: (IconCircleNode<string> | IconRectNode<string>)[];
    success: (IconCircleNode<string> | IconPathNode<string>)[];
    sync: IconPathNode<string>[];
    terminal: (IconPathNode<string> | IconRectNode<string>)[];
    tray: IconPathNode<string>[];
    unknown: (IconCircleNode<string> | IconPathNode<string>)[];
    unlink: IconPathNode<string>[];
    unlock: (IconPathNode<string> | IconRectNode<string>)[];
    up: IconPathNode<string>[];
    upload: (IconGroupNode<string> | IconPathNode<string>)[];
    video: (IconPathNode<string> | IconRectNode<string>)[];
    videoOff: (IconGroupNode<string> | IconPathNode<string>)[];
    volume: (IconPathNode<"speaker"> | IconPathNode<"wave1"> | IconPathNode<"wave2">)[];
    volumeOff: IconPathNode<string>[];
    warning: (IconGroupNode<string> | IconPathNode<string>)[];
    watch: (IconCircleNode<string> | IconPathNode<string>)[];
    widget: IconRectNode<string>[];
    wifi: (IconPathNode<"arc1"> | IconPathNode<"arc2"> | IconPathNode<"arc3"> | IconPathNode<"dot">)[];
    wifiOff: (IconGroupNode<string> | IconPathNode<string>)[];
    window: IconGroupNode<string>[];
    windowMaximize: IconRectNode<string>[];
    windowMinimize: IconPathNode<string>[];
    windowRestore: (IconPathNode<string> | IconRectNode<string>)[];
    wrench: IconPathNode<string>[];
};
export type IconName = keyof typeof GLYPHS;
/** The parts of one icon a host may address by id (never, for an icon with
 *  no ids). */
export type IconPartId<Name extends IconName> = (typeof GLYPHS)[Name][number] extends {
    readonly id?: infer Id;
} ? Extract<Id, string> : never;
export declare const ICON_GLYPHS: {
    readonly [Name in IconName]: IconGlyph<IconPartId<Name>>;
};
/** Every icon name, in the table's order. */
export declare const ICON_NAMES: readonly IconName[];
/** Icons that never move, each with its reason. Every other icon has at
 *  least one moving part. */
export declare const STATIC_ICONS: Readonly<Partial<Record<IconName, string>>>;
export {};
