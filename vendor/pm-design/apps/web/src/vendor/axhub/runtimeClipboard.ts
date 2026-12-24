// Adapted from Axhub Make (Apache-2.0). See LICENSE and NOTICE.
function encodeSvgToBase64(svgContent: string): string {
    const bytes = new TextEncoder().encode(svgContent);
    let binary = '';
    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });
    return btoa(binary);
}

export function buildRuntimeComponentAxvgPayload(params: {
    svgContent: string;
    width: number;
    height: number;
}) {
    const svgBase64 = encodeSvgToBase64(params.svgContent);
    let hash = 0;
    for (let i = 0; i < svgBase64.length; i += 1) {
        hash = (hash << 5) - hash + svgBase64.charCodeAt(i);
        hash |= 0;
    }

    const imageKey = `(svg)${Math.abs(hash).toString(36)}`;
    const itemId = globalThis.crypto?.randomUUID?.()
        ?? `axhub-runtime-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

    return {
        scene: {
            items: [{
                data: imageKey,
                isHash: true,
                corners: [],
                rect: {
                    location: { x: 113, y: 69 },
                    size: { width: params.width, height: params.height },
                },
                type: 4,
                opacity: 1,
                backgroundFills: [{
                    color: { r: 1, g: 1, b: 1, a: 1 },
                    type: 1,
                    enabled: true,
                }],
                strokes: [{
                    fill: {
                        color: { r: 0.8, g: 0.8, b: 0.8, a: 1 },
                        type: 1,
                        enabled: true,
                    },
                    alignment: 0,
                }],
                strokePattern: [0, 0],
                strokeThickness: 0,
                text: {
                    paragraphs: [{
                        inlines: [{
                            text: '',
                            textColor: { r: 0, g: 0, b: 0, a: 1 },
                            highlight: { r: 0, g: 0, b: 0, a: 0 },
                            size: 13,
                            family: 'Arial',
                            typeface: null,
                            underline: false,
                            strikethrough: false,
                            superscript: 0,
                            baselineOffset: 0,
                            characterSpacing: 0,
                            transform: 0,
                            weight: 400,
                            style: 0,
                            stretch: 5,
                            type: 0,
                        }],
                        horizontalAlignment: 0,
                        lineSpacing: 15,
                        textListInfo: {
                            indentLevel: 0,
                            listChar: null,
                            listType: 0,
                        },
                    }],
                },
                textAlignment: 1,
                textPadding: [2, 2, 2, 2],
                effects: [{
                    shadowType: 1,
                    offset: { x: 0, y: 5 },
                    blur: 5,
                    spread: 0,
                    color: { r: 0, g: 0, b: 0, a: 0.34901960784313724 },
                    type: 1,
                    enabled: false,
                }, {
                    shadowType: 0,
                    offset: { x: 5, y: 5 },
                    blur: 5,
                    spread: 0,
                    color: { r: 0, g: 0, b: 0, a: 0.34901960784313724 },
                    type: 1,
                    enabled: false,
                }, {
                    blurType: 1,
                    radius: 4,
                    type: 0,
                    enabled: false,
                }, {
                    blurType: 0,
                    radius: 4,
                    type: 0,
                    enabled: false,
                }],
                textShadows: [{
                    shadowType: 0,
                    offset: { x: 1, y: 1 },
                    blur: 5,
                    spread: 0,
                    color: { r: 0, g: 0, b: 0, a: 0.6470588235294118 },
                    type: 1,
                    enabled: false,
                }],
                rotation: 0,
                textRotation: 0,
                flippedHorizontal: false,
                flippedVertical: false,
                visible: true,
                isMask: false,
                maskedScene: null,
                meta: null,
                isLocked: false,
                itemType: 1,
                id: itemId,
                name: 'axhub-react-runtime',
                resizingConstraints: {
                    hasFixedHeight: false,
                    hasFixedWidth: false,
                    hasFixedBottom: false,
                    hasFixedTop: false,
                    hasFixedRight: false,
                    hasFixedLeft: false,
                },
                isNameDynamic: false,
            }],
        },
        masters: null,
        imageMap: {
            [imageKey]: svgBase64,
        },
    };
}
