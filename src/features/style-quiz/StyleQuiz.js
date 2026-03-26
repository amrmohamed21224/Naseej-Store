/**
 * Style Quiz Feature Module
 * File: src/features/style-quiz/StyleQuiz.js
 *
 * Responsibility:
 *   - Define the complete quiz question tree (data-driven, not hardcoded in UI)
 *   - Score user answers and compute a rich style profile
 *   - Persist the quiz result and update the global style profile via state
 *   - Zero DOM dependency — the UI layer reads `getQuestions()` and calls `submitAnswers()`
 */

import { appStore } from '../../core/AppState.js';

// ─────────────────────────────────────────────────────────────────────────────
// Quiz question definitions.
// The UI reads this structure to build the quiz dynamically.
// Each option maps to style "tags" used for profile inference.
// ─────────────────────────────────────────────────────────────────────────────
const QUIZ_QUESTIONS = [
    {
        id: 'occasion',
        text: 'في الغالب، تلبس في أي مناسبة؟',
        multiSelect: true,
        options: [
            { id: 'work',    text: '💼 الشغل',          tags: { preferredOccasions: ['شغل'],    preferredStyles: ['رسمي'] } },
            { id: 'casual',  text: '☕ النزهة اليومية', tags: { preferredOccasions: ['يومي'],   preferredStyles: ['كاجوال'] } },
            { id: 'sport',   text: '🏋️ الرياضة',       tags: { preferredOccasions: ['رياضة'],  preferredStyles: ['رياضي'] } },
            { id: 'event',   text: '🎉 المناسبات',       tags: { preferredOccasions: ['مناسبة'], preferredStyles: ['أنيق'] } },
        ],
    },
    {
        id: 'color',
        text: 'ما هي الألوان اللي بتحبها في ملابسك؟',
        multiSelect: true,
        options: [
            { id: 'neutrals',   text: 'أبيض، أسود، بيج',         tags: { preferredColors: ['أبيض', 'أسود', 'بيج'] } },
            { id: 'earth',      text: 'ألوان ترابية (بني، زيتي)', tags: { preferredColors: ['بني', 'زيتي', 'خاكي'] } },
            { id: 'vivid',      text: 'ألوان زاهية ومبهجة',       tags: { preferredColors: ['أحمر', 'أزرق', 'أصفر'] } },
            { id: 'pastel',     text: 'ألوان باستيل ناعمة',       tags: { preferredColors: ['وردي فاتح', 'بيبي بلو', 'لافندر'] } },
        ],
    },
    {
        id: 'fit',
        text: 'من حيث القصة، إيه اللي يناسبك أكتر؟',
        multiSelect: false,
        options: [
            { id: 'slim',     text: 'ضيقة ومحددة (Slim Fit)',     tags: { preferredStyles: ['slim'] } },
            { id: 'regular',  text: 'عادية ومريحة (Regular Fit)', tags: { preferredStyles: ['regular'] } },
            { id: 'oversized',text: 'واسعة (Oversized / Relaxed)', tags: { preferredStyles: ['oversized'] } },
        ],
    },
    {
        id: 'icon',
        text: 'شخصيتك في الموضة أقرب لمين فيهم؟',
        multiSelect: false,
        options: [
            { id: 'classic',  text: '🎩 الكلاسيك الأنيق — هادي وراقي',      tags: { preferredStyles: ['كلاسيك', 'رسمي'] } },
            { id: 'trendy',   text: '🔥 الترند دايماً — عارف/ة آخر صيحة',  tags: { preferredStyles: ['عصري', 'ترندي'] } },
            { id: 'sporty',   text: '⚡ الأثليتيك — عملي وحيوي',            tags: { preferredStyles: ['رياضي', 'عملي'] } },
            { id: 'creative', text: '🎨 الكريتيف — مميز وخارج الصندوق',    tags: { preferredStyles: ['إبداعي', 'فريد'] } },
        ],
    },
];

// ─────────────────────────────────────────────────────────────────────────────
// Tag → WooCommerce category mapping.
// Used to translate style preferences into product catalog categories
// so that other modules (OutfitStylist, BundleRecommender) can consume the profile.
// ─────────────────────────────────────────────────────────────────────────────
const STYLE_TO_CATEGORY_MAP = {
    'رسمي':    ['قمصان', 'بناطيل'],
    'كاجوال':  ['تيشيرتات', 'جينز'],
    'رياضي':   ['تيشيرتات', 'بناطيل رياضية', 'أحذية رياضية'],
    'أنيق':    ['فساتين', 'بدلات'],
};

export default class StyleQuiz {

    /**
     * Returns the full quiz structure.
     * The UI layer reads this to render questions dynamically — never hardcoded in HTML.
     * @returns {Array<Object>}
     */
    static getQuestions() {
        return QUIZ_QUESTIONS;
    }

    /**
     * Check if the user has already completed the quiz.
     * @returns {boolean}
     */
    static isCompleted() {
        return !!appStore.state.styleQuiz?.completedAt;
    }

    /**
     * Core method: Process user's answers, infer the style profile, and persist results.
     *
     * @param {Object} answers - Map of questionId → [selectedOptionId|selectedOptionId[]]
     *   Example: { occasion: ['work', 'casual'], color: ['neutrals'], fit: 'regular', icon: 'classic' }
     *
     * @returns {Object} The computed quiz result object
     */
    static submitAnswers(answers) {
        if (!answers || Object.keys(answers).length === 0) {
            throw new Error('[StyleQuiz] Cannot submit empty answers.');
        }

        // Collect all selected option tags
        const collectedTags = this._collectTags(answers);

        // Deduplicate and merge tags into a unified inferred profile
        const inferredProfile = this._inferProfile(collectedTags);

        // Determine dominant style archetype
        const archetype = this._computeArchetype(inferredProfile.preferredStyles);

        const quizResult = {
            answers,
            inferredProfile,
            archetype,
            completedAt: new Date().toISOString(),
        };

        // Persist to state — AppState mutation also merges into styleProfile
        appStore.dispatch('SAVE_QUIZ_RESULT', quizResult);

        return quizResult;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private Processing Helpers
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Walk through answers, look up matching quiz options, and collect all their tags.
     */
    static _collectTags(answers) {
        const collected = {};

        QUIZ_QUESTIONS.forEach(question => {
            const selectedIds = answers[question.id];
            if (!selectedIds) return;

            const ids = Array.isArray(selectedIds) ? selectedIds : [selectedIds];

            ids.forEach(optionId => {
                const option = question.options.find(o => o.id === optionId);
                if (!option) return;

                // Merge each tag array into `collected`
                Object.entries(option.tags).forEach(([key, values]) => {
                    collected[key] = [...(collected[key] ?? []), ...values];
                });
            });
        });

        return collected;
    }

    /**
     * Deduplicate collected tags and expand to product categories.
     */
    static _inferProfile(tags) {
        const preferredStyles    = [...new Set(tags.preferredStyles    ?? [])];
        const preferredColors    = [...new Set(tags.preferredColors    ?? [])];
        const preferredOccasions = [...new Set(tags.preferredOccasions ?? [])];

        // Expand styles to catalog categories for recommendation engines
        const preferredCategories = [...new Set(
            preferredStyles.flatMap(style => STYLE_TO_CATEGORY_MAP[style] ?? [])
        )];

        return {
            preferredStyles,
            preferredColors,
            preferredOccasions,
            preferredCategories,
            completedQuiz: true,
        };
    }

    /**
     * Computes the user's dominant style archetype label based on their style tags.
     * Returns a human-readable label used in the UI profile card.
     */
    static _computeArchetype(styles = []) {
        const ARCHETYPES = {
            'رياضي':   { label: 'اللاعب الرياضي ⚡',          desc: 'عملي، حيوي، ومريح دايماً' },
            'رسمي':    { label: 'الأنيق الكلاسيك 🎩',         desc: 'هادي وراقي في كل إطلالة' },
            'كاجوال':  { label: 'الروح العصرية ☕',            desc: 'مريح ومتناسق بدون مجهود' },
            'إبداعي':  { label: 'المبدع الاستثنائي 🎨',       desc: 'تعبر بملابسك عن شخصيتك الفريدة' },
            'ترندي':   { label: 'صاحب الترند 🔥',             desc: 'دايماً في قلب الموضة' },
        };

        // Find the first matching archetype with a tag present in user styles
        const matched = Object.keys(ARCHETYPES).find(tag => styles.includes(tag));
        return ARCHETYPES[matched] ?? { label: 'المتذوق الأنيق ✨', desc: 'أسلوبك فريد ومتنوع' };
    }
}
