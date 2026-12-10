/**
 * @module Fumen
 */


import { Renderer } from "./renderer";
import * as common from "../common/common";
import * as graphic from "./graphic";
import * as presets from "./presets";
import { getMusicFontProfile } from "./music_font_profiles";
import { signatureCount, signatureMarks, signatureAccidentals, readClef, bottomLineStep } from "./signature";

/**
 * @typedef RenderParam
 * @global
 * @description An Object to specify prameters for rendering engine
 * @property {Number} [paper_width=375] Width of the paper
 * @property {Number} [paper_height=667] Height of the paper. If 0 is specified, the paper height is fit to its contents.
 * @property {float} [text_size=1.0] Text size as a ratio to default size. 0.9 means 10% smaller than default size.
 * @property {int} [base_font_size] Font size of the chord symbols.
 * @property {float} [chord_font_scale=1.0] Additional multiplier for chord symbol sizing. Applied with base_font_size for all music fonts.
 * @property {int} [title_font_size] Title font size
 * @property {int} [artist_font_size] Artist font size
 * @property {int} [x_offset] Margin of the left and right side of the paper.
 * @property {int} [x_offset_left=null] Margin of the right side of the paper. x_offset applies when null is specified.
 * @property {int} [x_offset_right=null] Margin of the left side of the paper. x_offset applies when null is specified.
 * @property {int} [y_offset] Margin of the top and bottom side of the paper.
 * @property {int} [y_offset_top=null] Margin of top side of the paper. y_offset applies when null is specified. In case header is drawn, this does not apply.
 * @property {int} [y_offset_bottom=null] Margin of top side of the paper. y_offset applies when null is specified. In case header is drawn, this does not apply
 * @property {int} [y_header_margin] Margin of the top y when header is shown (normally, firstpage)
 * @property {int} [y_title_offset] Top offset for title
 * @property {int} [y_subtitle_offset] Top offset for sub-title
 * @property {int} [y_artist_offset] Top offset for artist row
 * @property {int} [y_footer_offset] Bottom offset for footer
 * @property {string} [page_of_format] Page number in the footer, e.g. "{page} of {pages}" (default "{page}/{pages}")
 * @property {String} [music_font="bravura"] Music font selector. "bravura" and "petaluma" are built-in options, and "custom" uses music_font_data.
 * @property {Object} [music_font_data] Custom music glyph set keyed by glyph names (e.g. "uniE0A2"), each with at least dataURL.
 * @property {String} [minor_chord_style="minus"] Minor triad marker style: "minus" renders `-`, "m" renders lowercase `m`.
 * @property {int} [section_margin_top=0] Extra vertical space before the first row of each new block, except at the top of a page.
 * @property {String} [default_row_align="left"] Default alignment for rows without an explicit prefix: "left", "right", or "expand".
 */
var SR_RENDER_PARAM = {
    // Paper setting
    paper_width     : 375, // iPhone 8 etc, the top share as of 2020
    paper_height    : 667, // iPhone 8 etc, , the top share as of 2020
    text_size       : 1.0, // total canvas size will be [paper_width * text_size, paper_height*text_size]. NOTE that even the canvas size is scaled with text_size, any coordinate unit/size infomation inside the renderer stays the same and no need to be conscious about text_size value.
    pixel_ratio     : 2, // integer. null : use system default, this is not configurable in source as it is memoried in global variable.
    ncol            : 1, // Number of columns of score inside the paper
    nrow            : 1, // Number of rows of score inside the paper

    // Papaer Margins
    y_title_offset      : 5,
    y_subtitle_offset   : 19,
    y_artist_offset     : 19,
    y_header_margin     : 2, // Margin between header and first row
    y_offset            : 10,  // Without header
    x_offset            : 10,
    y_offset_top        : null,  // Without header. Use y_offset as a deafult.
    y_offset_bottom     : null,  // Without footer. Use y_offset as a deafult.
    narrow_page_width   : 500, // A page narrower than this (a phone held upright) takes narrow_page_x_offset as its left and right margins, where the caller sets none
    narrow_page_x_offset: 3,
    x_offset_left       : null,  // Use x_offset as a default when null is specified.
    x_offset_right      : null,  // Use x_offset as a default when null is specified.
    y_footer_offset     : 15,

    // Font size settings
    reharsal_mark_font_size : 12,
    title_font_size         : 14,
    subtitle_font_size      : 12,
    artist_font_size        : 14, // 
    // Letter case as drawn (the chart's text is untouched): "none" as written, "upper" all
    // capitals, "small" small capitals (what is written lower case as smaller capitals).
    title_caps              : "none",
    artist_caps             : "none",
    reharsal_mark_caps      : "none",
    base_font_size          : 28, // Chord symbol font size
    chord_font_scale        : 1.0, // Additional chord-only scaling
    music_font              : "bravura", // bravura | petaluma | custom
    music_font_data         : null, // Used only when music_font is custom
    subtitle_font           : null,
    artist_font             : null,
    annotation_font         : null,
    
    // Font configs. Please refer to CSS font configs for the meaning of each variable. http://www.htmq.com/style/font.shtml .
    // Font size config is done separately above. Gives as array with priority order.  
    repeat_mark_font: [{
        "font-family": "'Times New Roman'", // make sure to include quation for font name.
        //"font-style": "italic",
        "font-weight": "bold"
    }],
    title_font: [{
        "font-weight": "bold"
    }],

    // Row Settings 
    /// Vertical settings
    row_height          : 28, // Basic height of the measure when no rs, mu and ml area is drawn
    base_body_height    : 28, // Height in body area (not applicable for RS area) used for simile and rest rendering. Recommended to keep this value irrespective of row_height.
    row_margin          : 4, // Margin between next y_base and lower edge of Measure Lower Area
    section_margin_top  : 0, // Additional gap before rows that start a new block
    rs_area_height      : 24, // Rhythm Slashes Area // 
    // Without a staff (the default) a bar's written rhythm is drawn in the bar itself, and
    // that bar's chord names go above it. The names go up a little and the rhythm down a little,
    // so the two together sit about centred on the barlines.
    rhythm_chord_lift    : 13, // How far above their plain-row place those chord names sit
    rhythm_drop          : 11, // How far below the middle of the bar row the noteheads sit
    rhythm_room_below    : 14, // Under the bar row, for the stems that overhang it
    rhythm_stem_length   : 13, // Stems are shorter than on a staff (note_bar_length)
    rhythm_flag_stem_extra: 4, // A lone flagged note's stem is this much longer, so its flag clears the head
    rhythm_ending_raise  : 3,  // An ending's bracket is raised this much, to clear the lifted chord names
    rm_area_height      : 15, // Rehearsal Mark Area
    mu_area_height      : 15, // Measure Upper Area ( Repeat signs area )
    ml_row_height       : 10, // Measure Lower Area ( Lyrics etc.. )

    rm_margin_top       : 0, // Margin between MU and chord
    rm_margin_bottom    : 0, // Margin between MU and chord
    mu_margin_top       : 0, // Margin between MU and chord
    mu_margin_bottom    : 2, // Margin between MU and chord
    margin_top          : 0, // Margin between MU and chord
    margin_bottom       : 0, // Margin between MU and chord
    rs_margin_top       : 0, // Margin between chord and rythm slash
    rs_margin_bottom    : 10, // Margin below chord and rhthm slash
    ml_margin_top       : 0, // Margin between (chord/rythm slash) and measure lower(lyrics etc) rea
    ml_margin_bottom    : 0, // Margin between (chord/rythm slash) and measure lower(lyrics etc) rea

    xtimes_mark_y_margin: 2, // Margin between body/RS are and "(x times)" mark.

    // Horizontal settings
    header_body_margin  : 5, // Margin between header and body (x-direction): room after the barline
    wrap_notated_rows   : false, // true: a row with pitched notes that is wider than the page is broken at a barline, not squeezed to fit as rows are otherwise
    note_lead           : 10, // More room after the barline on a staff with pitched notes: a note head, its stem or its accidental is not drawn against the line
    body_footer_margin  : 2, // Margin between body and footer (x-direction)

    // Chord settings
    on_bass_style           : "right", // right|below
    on_bass_below_y_offset  : 0,
    minor_chord_style       : "minus", // minus|m
    default_row_align       : "left", // left|right|expand
    
    // Rhythm Shalsh / Notes rendering settings
    balken_width            : 3,
    note_bar_length         : 24/4*3.5, // 3.5 times of interval is the conventional length
    note_flag_interval      : 5,
    rs_elem_min_room        : 5, // Minimum room after RS area elements in x-direction

    // Rendering optimization settings
    optimize_type                   : 4, // 0 : Constant room for each flexible element. 1: Uniform ratio (propotional to each fixed width of flexible element), 2: Evenly division of measures(force), 3: Evenly division of measures as much as possible
    opt2_room_dist                  : 1, // Room per elem assignment type for type 2. 0 : constant room, 1 : uniform ratio. Applicable for type2 and type4. 
    vertical_align                  : 1, // 1: Enable, 0: Disable
    vertical_align_intensity        : 0.9, // Vertical align intensity 0:No align, 1:Always align
    inner_vertical_align            : 1, // 1: Enable, 0: Disable
    inner_vertical_align_intensity  : 0.5, // Vertical align intensity 0:No align, 0.5 : align if no compression, 1:Always align
    master_elem_selection           : "default", // "chord" | "rs"
    scale_if_overlap                : 1, // 1 or 0
    background_color                : "white", // null will be transparent
    // Colours by role. What a mark is for says what colour it is, so marks that go together read
    // as a pair: everything that repeats in one colour, every sign and jump in another.
    // color_preset names a set (COLOR_PRESETS); colors, a map of role to CSS colour, changes or
    // adds to it (null for a role: the plain ink). Roles: title, subtitle, artist, section, chord,
    // comment, time, repeat, sign, barline.
    color_preset                    : "roles", // "roles" | "accent" | "plain"
    colors                          : null,
    row_gen_mode                    : "default", // "dfault" | "constant_meas"
    row_gen_n_meas                  : 4
};

/**
 * Callback function when new canvas is requested by renderer.
 * @global
 * @callback canvasProvider
 * @return {(HTMLElement|import("./svg_canvas").SvgCanvas|Promise<HTMLElement|import("./svg_canvas").SvgCanvas>)} HTML canvas element, or an SvgCanvas to get SVG
 */

/**
 * The colour sets a chart can be drawn in. Each colour reads on white, and on the dark page the
 * apps make of it (inverted, hue kept).
 *  - roles: time signatures are green, what repeats is blue, signs and jumps are orange. The
 *    three are far apart from one another and from black, also as red-green colour blindness
 *    sees them (blue, vermilion and bluish green, after Okabe and Ito, darkened to read as text).
 *  - accent: everything that is not a chord in one red.
 *  - plain: one ink.
 */
export const COLOR_PRESETS = {
    plain: {},
    roles: { time: "#00805d", repeat: "#0072b2", sign: "#c75300" },
    accent: { section: "#c0392b", time: "#c0392b", repeat: "#c0392b", sign: "#c0392b" }
};

/** The colour of each role that has one, from the render parameters. */
export function resolveColors(param) {
    const preset = COLOR_PRESETS[param && param.color_preset];
    const colors = Object.assign({}, preset || {});
    const own = param && param.colors;
    if (own && typeof own === "object") {
        for (const role of Object.keys(own)) {
            if (typeof own[role] === "string" && own[role]) colors[role] = own[role];
            else delete colors[role];
        }
    }
    return colors;
}

export class DefaultRenderer extends Renderer {

    /**
     * Default Renderer class for HTML canvas element
     * @param {(HTMLElement|import("./svg_canvas").SvgCanvas|canvasProvider)} canvas - HTML canvas element (or SvgCanvas) to draw the image. Or, callback function which returns one.
     * @param {RenderParam} [param={}] - Parameter for the rednering. If not specified, internal default values are used.
     */
    constructor(canvas, param={}) {
        super();

        if(typeof(canvas)=="function"){
            this.canvas_provider = canvas;
            this.canvas = null;
        }else{
            this.canvas = canvas;
            if(canvas.id === undefined){ canvas.id = "thefumencanvas"; } // dummy }
            this.canvas_provider = null;    
        }

        this.memCanvas = null; // Canvas on memory used for screening

        this.init_param = common.deepcopy(SR_RENDER_PARAM); // Default parameters

        // Overwrite with preset if specified
        if("preset" in param){
            let preset = param.preset;
            for (let key in presets[preset]) {
                this.init_param[key] = common.deepcopy(presets[preset][key]);
            }
        }

        this.mergeParam(this.init_param, param, false);
        this.side_margin_given = this.givesSideMargin(param);
        
        this.track = null;

        this.context = {
            pageidx: 0,
            current_canvas: null
        };
        this.music_font = null;
        this.text_render_config = {
            defaultTextFontConfs: null,
            defaultTextSizeScale: 1.0
        };
    }

    setoffsetparam(param){
        // null/undefined fall back to the shared offset; an explicit 0 means no margin.
        const or = (v, fallback) => (v === null || v === undefined) ? fallback : v;
        if("y_offset" in param) param.y_offset_top    = or(param.y_offset_top,    param.y_offset);
        if("y_offset" in param) param.y_offset_bottom = or(param.y_offset_bottom, param.y_offset);
        if("x_offset" in param) param.x_offset_left   = or(param.x_offset_left,   param.x_offset);
        if("x_offset" in param) param.x_offset_right  = or(param.x_offset_right,  param.x_offset);
    }

    /** Whether the caller says what the left and right margins are (x_offset, or either side's). */
    givesSideMargin(param){
        return !!param && ["x_offset", "x_offset_left", "x_offset_right"].some((k) => param[k] !== null && param[k] !== undefined);
    }

    getRenderParamForRun(param){
        let merged = common.deepcopy(this.init_param);
        this.mergeParam(merged, param, false);
        // A page as narrow as a phone's screen keeps little margin of its own (the screen's edge
        // is margin enough, and every point of width counts), unless the caller says what to keep.
        if(!this.side_margin_given && !this.givesSideMargin(param)){
            const page_width = merged.paper_width / (merged.text_size || 1) / (merged.ncol || 1);
            if(page_width < merged.narrow_page_width){
                merged.x_offset_left = merged.narrow_page_x_offset;
                merged.x_offset_right = merged.narrow_page_x_offset;
            }
        }
        return merged;
    }

    getMusicFontRequest(param){
        if(param.music_font === "custom"){
            return {
                type: "custom",
                music_font_data: param.music_font_data
            };
        }
        if(param.music_font === "petaluma"){
            return { type: "petaluma" };
        }
        return { type: "bravura" };
    }

    applyTextProfile(runtimeParam, userParam){
        const textProfile = this.music_font_profile.text;
        const hasOwn = (obj, key)=>Object.prototype.hasOwnProperty.call(obj, key);
        const hasConstructorOverride = (key)=>
            JSON.stringify(this.init_param[key]) !== JSON.stringify(SR_RENDER_PARAM[key]);
        const shouldApplyProfileValue = (key)=>
            !(hasOwn(userParam, key) || hasConstructorOverride(key));
        if(textProfile.paramOverrides){
            Object.keys(textProfile.paramOverrides).forEach((key)=>{
                if(shouldApplyProfileValue(key)){
                    runtimeParam[key] = textProfile.paramOverrides[key];
                }
            });
        }
        this.text_render_config = {
            defaultTextFontConfs: textProfile.defaultTextFontConfs || null,
            defaultTextSizeScale:
                (typeof textProfile.defaultTextSizeScale === "number" && textProfile.defaultTextSizeScale > 0)
                    ? textProfile.defaultTextSizeScale
                    : 1.0
        };
        if(textProfile.titleFont && shouldApplyProfileValue("title_font")){
            runtimeParam.title_font = common.deepcopy(textProfile.titleFont);
        }
        if(textProfile.subtitleFont && shouldApplyProfileValue("subtitle_font")){
            runtimeParam.subtitle_font = common.deepcopy(textProfile.subtitleFont);
        }
        if(textProfile.artistFont && shouldApplyProfileValue("artist_font")){
            runtimeParam.artist_font = common.deepcopy(textProfile.artistFont);
        }
        if(textProfile.annotationFont && shouldApplyProfileValue("annotation_font")){
            runtimeParam.annotation_font = common.deepcopy(textProfile.annotationFont);
        }
        if(textProfile.repeatMarkFont && shouldApplyProfileValue("repeat_mark_font")){
            runtimeParam.repeat_mark_font = common.deepcopy(textProfile.repeatMarkFont);
        }
    }

    /**
     * Render the track
     * @param {Track} track - Track object passed from Parser.parse function 
     * @param {RenderParam} [param={}] - Rendering parameter for this rendering. Supercedes(field by field) the prameters specified in constructor. 
     */
    render(track, param={}) {
        this.track = track;
        const runtimeParam = this.getRenderParamForRun(param);
        const musicFontRequest = this.getMusicFontRequest(runtimeParam);
        this.music_font_profile = getMusicFontProfile(musicFontRequest.type);
        this.applyTextProfile(runtimeParam, param);

        const preloadTasks = [graphic.PreloadJsonFont(musicFontRequest)];
        if(musicFontRequest.type === "petaluma"){
            preloadTasks.push(graphic.preloadPetalumaTextFonts());
        }

        return Promise.all(preloadTasks)
        .then((results)=>{
            const music_font = results[0];
            this.music_font = music_font;
            return this.renderImpl(track, runtimeParam);
        });
    }

    field_sum(arr,field){
        return arr.reduce( (acc,e)=>{ let obj={}; obj[field]=acc[field]+e[field]; return obj;} )[field];
    }

    optimizeType0(row_elements_list, x_width_info, total_width){

        let num_flexible_rooms = this.field_sum(x_width_info,"meas_num_flexible_rooms");
        let fixed_width = this.field_sum(x_width_info,"meas_fixed_width");
            
        let room_per_elem_constant = (total_width - fixed_width) / num_flexible_rooms; // Constant room for all room
            
        row_elements_list.forEach((e,mi)=>{
            let room_per_elem = room_per_elem_constant;
            e.renderprop.room_per_elem =
                new Array(x_width_info[mi].meas_num_flexible_rooms).fill(room_per_elem);
            e.renderprop.total_room = room_per_elem * x_width_info[mi].meas_num_flexible_rooms;
            x_width_info[mi].measure_width = e.renderprop.total_room + x_width_info[mi].meas_fixed_width;
            e.renderprop.measure_width = x_width_info[mi].measure_width;
            e.renderprop.meas_fixed_width = x_width_info[mi].meas_fixed_width;
            e.renderprop.body_fixed_width = x_width_info[mi].body_fixed_width;
            e.renderprop.meas_num_flexible_rooms = x_width_info[mi].meas_num_flexible_rooms;
        });
    }

    roomForEqualRatioDivison(x_width_info, total_width, 
        num_meas, num_meas_to_consider){
        
        let num_flexible_rooms = this.field_sum(x_width_info,"meas_num_flexible_rooms");
        let fixed_width = this.field_sum(x_width_info,"meas_fixed_width");
        let fixed_width_flexbile_only = this.field_sum(x_width_info,"body_fixed_width");
        let fixed_width_others = fixed_width - fixed_width_flexbile_only;

        let room_per_elem_even_ratio_meas = [];
        let room_per_meas_even_ratio_meas = []; // room per measure for each meas in case even division of width for each measure
        // Used for optimize type = 1 
        let room_per_elem_uniform_ratio = (total_width - fixed_width_others) / fixed_width_flexbile_only;
        //console.log("S for type1 = " + room_per_elem_uniform_ratio);
        
        for(let mi=0; mi < num_meas; ++mi){
            let fixed_width_flexbile_only_details = common.deepcopy(x_width_info[mi]["body_fixed_width_details"]);

            let room_per_elem = new Array(x_width_info[mi].meas_num_flexible_rooms);
            let room_per_meas = 0;
            for(let ii=0; ii< x_width_info[mi].meas_num_flexible_rooms; ++ii){
                room_per_elem[ii] = 
                    (room_per_elem_uniform_ratio-1) * fixed_width_flexbile_only_details[ii];
                room_per_meas += room_per_elem[ii];
            }
            room_per_elem_even_ratio_meas.push(room_per_elem);
            room_per_meas_even_ratio_meas.push(room_per_meas);
        }

        return {
            "S": room_per_elem_uniform_ratio,
            "room_per_elem":room_per_elem_even_ratio_meas, 
            "room_per_meas":room_per_meas_even_ratio_meas};
    }

    optimizeType1(row_elements_list, x_width_info, total_width,
        num_meas, num_meas_to_consider, reduced_meas_valid){
        
        let room_equal_ratio = this.roomForEqualRatioDivison(x_width_info, total_width, 
            num_meas, num_meas_to_consider);
        
        row_elements_list.forEach((e,mi)=>{
            e.renderprop.room_per_elem = room_equal_ratio.room_per_elem[mi];
            e.renderprop.total_room = room_equal_ratio.room_per_meas[mi]; //room_per_elem * x_width_info[mi].meas_num_flexible_rooms;
            x_width_info[mi].measure_width = e.renderprop.total_room + x_width_info[mi].meas_fixed_width;
            e.renderprop.measure_width = x_width_info[mi].measure_width;
            e.renderprop.meas_fixed_width = x_width_info[mi].meas_fixed_width;
            e.renderprop.body_fixed_width = x_width_info[mi].body_fixed_width;
            e.renderprop.meas_num_flexible_rooms = x_width_info[mi].meas_num_flexible_rooms;
        });
    }

    roomPerMeasForEqualDivison(x_width_info, total_width, 
        num_meas, num_meas_to_consider){
        let room_per_meas_even_meas = []; // room per measure for each meas in case even division of width for each measure
        for(let mi=0; mi < num_meas; ++mi){
            room_per_meas_even_meas.push(
                total_width/num_meas_to_consider - 
                x_width_info[mi].meas_fixed_width);
        }
        return room_per_meas_even_meas;
    }

    optimizeType2(row_elements_list, x_width_info, total_width, 
        num_meas, num_meas_to_consider, reduced_meas_valid, room_per_elem_dist, param){

        // Equal division
        let room_per_meas_even_meas = this.roomPerMeasForEqualDivison(
            x_width_info, total_width,
            num_meas, num_meas_to_consider);

        row_elements_list.forEach((e,mi)=>{
            if(room_per_elem_dist == 0){
                // type 2_0
                let room_per_elem = room_per_meas_even_meas[mi] / x_width_info[mi].meas_num_flexible_rooms;
                e.renderprop.room_per_elem = new Array(x_width_info[mi].meas_num_flexible_rooms).fill(room_per_elem);
            }else if(room_per_elem_dist == 1){
                // type 2_1
                e.renderprop.room_per_elem = new Array(x_width_info[mi].meas_num_flexible_rooms);
                let Sk = (room_per_meas_even_meas[mi] / x_width_info[mi].body_fixed_width) + 1.0;
                for(let ife = 0; ife < x_width_info[mi].meas_num_flexible_rooms; ++ife){
                    e.renderprop.room_per_elem[ife] = (Sk-1.0) * x_width_info[mi].body_fixed_width_details[ife];
                }
            }
            e.renderprop.total_room = room_per_meas_even_meas[mi];
            x_width_info[mi].measure_width = e.renderprop.total_room + x_width_info[mi].meas_fixed_width;
            e.renderprop.measure_width = x_width_info[mi].measure_width;
            e.renderprop.meas_fixed_width = x_width_info[mi].meas_fixed_width;
            e.renderprop.body_fixed_width = x_width_info[mi].body_fixed_width;
            e.renderprop.meas_num_flexible_rooms = x_width_info[mi].meas_num_flexible_rooms;
        });
            
        if(reduced_meas_valid && this.resolveRowAlign(row_elements_list, param) == "right")
            row_elements_list[0].renderprop.left_margin = total_width / 
                num_meas_to_consider * (num_meas_to_consider - num_meas);
    }

    optimizeType3(row_elements_list, x_width_info, total_width, 
        num_meas, num_meas_to_consider, reduced_meas_valid, param){
        // https://docs.google.com/document/d/1oPmUvAF6-KTsQrEovYJgMZSDqlztp4pL-XVs8uee7A4/edit?usp=sharing
        // Here alpha=1 case is filtered at the first IF statement, then we only consider the case
        // where room when optimize_type = 0 is positive.
        let num_flexible_rooms = this.field_sum(x_width_info,"meas_num_flexible_rooms");
        let fixed_width = this.field_sum(x_width_info,"meas_fixed_width");
        
        let room_per_meas_even_meas = this.roomPerMeasForEqualDivison(
            x_width_info, total_width,
            num_meas, num_meas_to_consider);
        
        let room_per_elem_constant = (total_width - fixed_width) / num_flexible_rooms; // Constant room for all room
        
        let alpha = null;

        if(room_per_elem_constant < 0){
            // No room in total.
            alpha = 1.0; // Type 0
        }else{
            alpha = 0.0;
            for(let mi=0; mi < num_meas; ++mi){
                if(room_per_meas_even_meas[mi] < 0){
                    let R0 = room_per_elem_constant * x_width_info[mi].meas_num_flexible_rooms;
                    let R2 = room_per_meas_even_meas[mi];
                    let alpha_dash = R2/(R2 - R0); // should be a positive value less than 1
                    alpha = Math.max(alpha, alpha_dash);
                }
            }
        }

        let row_total_width = 0;
        row_elements_list.forEach((e,mi)=>{
            let R0 = room_per_elem_constant * x_width_info[mi].meas_num_flexible_rooms;
            let R2 = room_per_meas_even_meas[mi];
            let room_per_elem = ( alpha * R0 + (1 - alpha) * R2 ) / x_width_info[mi].meas_num_flexible_rooms;
            e.renderprop.room_per_elem = new Array(x_width_info[mi].meas_num_flexible_rooms).fill(room_per_elem);
            e.renderprop.total_room = room_per_elem * x_width_info[mi].meas_num_flexible_rooms;
            x_width_info[mi].measure_width = e.renderprop.total_room + x_width_info[mi].meas_fixed_width;
            e.renderprop.measure_width = x_width_info[mi].measure_width;
            e.renderprop.meas_fixed_width = x_width_info[mi].meas_fixed_width;
            e.renderprop.body_fixed_width = x_width_info[mi].body_fixed_width;
            e.renderprop.meas_num_flexible_rooms = x_width_info[mi].meas_num_flexible_rooms;

            row_total_width += x_width_info[mi].measure_width; 
        });
        if(reduced_meas_valid && this.resolveRowAlign(row_elements_list, param) == "right")
            row_elements_list[0].renderprop.left_margin = total_width - row_total_width;
        console.log("alpha = " + alpha);
    }

    optimizeType4(row_elements_list, x_width_info, total_width, 
        num_meas, num_meas_to_consider, reduced_meas_valid, opt2_room_dist, param){
        // https://docs.google.com/document/d/1oPmUvAF6-KTsQrEovYJgMZSDqlztp4pL-XVs8uee7A4/edit?usp=sharing
        // Here alpha=1 case is filtered at the first IF statement, then we only consider the case
        // where room when optimize_type = 0 is positive.

        let room_per_meas_even_meas = this.roomPerMeasForEqualDivison(
            x_width_info, total_width, 
            num_meas, num_meas_to_consider);
        
        let room_equal_ratio = this.roomForEqualRatioDivison(
            x_width_info, total_width, 
            num_meas, num_meas_to_consider);

        let alpha = null;

        if(room_equal_ratio.S < 1){
            // No room in total.
            alpha = 1.0; // Type 1
        }else{
            alpha = 0.0;
            for(let mi=0; mi < num_meas; ++mi){
                if(room_per_meas_even_meas[mi] < 0){
                    let R1 = room_equal_ratio.room_per_meas[mi];
                    let R2 = room_per_meas_even_meas[mi];
                    let alpha_dash = R2/(R2 - R1); // should be a positive value less than 1
                    alpha = Math.max(alpha, alpha_dash);
                }
            }
        }

        let row_total_width = 0;
        row_elements_list.forEach((e,mi)=>{
            let R1 = room_equal_ratio.room_per_meas[mi];
            let R2 = room_per_meas_even_meas[mi];
            let room_per_elem = new Array(x_width_info[mi].meas_num_flexible_rooms);
            let room_per_meas = 0;
            for(let ii=0; ii< x_width_info[mi].meas_num_flexible_rooms; ++ii){
                let f_ratio = x_width_info[mi].body_fixed_width_details[ii] / x_width_info[mi].body_fixed_width;
                if(opt2_room_dist == 0){
                    room_per_elem[ii] = ( alpha * R1 * f_ratio + (1 - alpha) * R2 / x_width_info[mi].meas_num_flexible_rooms );
                }else if(opt2_room_dist == 1){
                    room_per_elem[ii] = ( alpha * R1 * f_ratio + (1 - alpha) * R2 * f_ratio );
                }
                room_per_meas += room_per_elem[ii];
            }
            e.renderprop.room_per_elem = room_per_elem;
            e.renderprop.total_room = room_per_meas;
            x_width_info[mi].measure_width = e.renderprop.total_room + x_width_info[mi].meas_fixed_width;
            e.renderprop.measure_width = x_width_info[mi].measure_width;
            e.renderprop.meas_fixed_width = x_width_info[mi].meas_fixed_width;
            e.renderprop.body_fixed_width = x_width_info[mi].body_fixed_width;
            e.renderprop.meas_num_flexible_rooms = x_width_info[mi].meas_num_flexible_rooms;

            row_total_width += x_width_info[mi].measure_width; 
        });
        if(reduced_meas_valid && this.resolveRowAlign(row_elements_list, param) == "right")
            row_elements_list[0].renderprop.left_margin = total_width - row_total_width;
    }

    resolveRowAlign(row_elements_list, param){
        let align = row_elements_list[0].align;
        if(align == "default"){
            if(param.default_row_align == "right" || param.default_row_align == "expand"){
                return param.default_row_align;
            }
            return "left";
        }
        return align;
    }

    collectForwardAlignedRowGroup(reharsal_x_width_info, start_row, param){
        let group = [];
        let base_num_meas = reharsal_x_width_info[start_row][0].length;
        let row = start_row;

        while (row < reharsal_x_width_info.length){
            let row_elements_list = reharsal_x_width_info[row][0];
            let row_num_meas = row_elements_list.length;
            let row_align = this.resolveRowAlign(row_elements_list, param);

            if(row === start_row){
                group.push(reharsal_x_width_info[row]);
                row += 1;
                continue;
            }

            if(row_num_meas > base_num_meas){
                // A shorter row set to expand ("<>") fills the width by itself: it cannot share
                // columns with a longer row after it (grouped with one, the draw stopped with
                // "Forward alignment process error"). The longer row starts the next group.
                let short_expand = group.some((g) => g[0].length < row_num_meas && this.resolveRowAlign(g[0], param) === "expand");
                if(short_expand) break;
                base_num_meas = row_num_meas;
                group.push(reharsal_x_width_info[row]);
            }else if(row_num_meas === base_num_meas){
                group.push(reharsal_x_width_info[row]);
            }else if(row_align !== "expand"){
                group.push(reharsal_x_width_info[row]);
            }else{
                break;
            }
            row += 1;
        }

        return {
            group: group,
            next_row: row,
            base_num_meas: base_num_meas
        };
    }

    getAlignedMeasureRefIndex(globalmi, row_elements_list, base_num_meas, param){
        let mi_ref = globalmi;
        let resolved_align = this.resolveRowAlign(row_elements_list, param);
        if(row_elements_list.length < base_num_meas){
            if(resolved_align == "right"){
                if(globalmi >= (base_num_meas - row_elements_list.length) ){
                    mi_ref = globalmi - (base_num_meas - row_elements_list.length);
                }else{
                    mi_ref = null;
                }
            }else if(resolved_align == "left"){
                if(globalmi < row_elements_list.length){
                    mi_ref = globalmi;
                }else{
                    mi_ref = null;
                }
            }else{
                throw "Forward alignment process error";
            }
        }else if(row_elements_list.length > base_num_meas){
            throw "Forward alignment process error";
        }
        return mi_ref;
    }

    determineRooms(param, reharsal_x_width_info, total_width){
        // Optimize width of each measure
        let row = 0;

        while (row < reharsal_x_width_info.length){
            let group_ret = this.collectForwardAlignedRowGroup(reharsal_x_width_info, row, param);
            let aligned_row_group = group_ret.group;
            let base_num_meas = group_ret.base_num_meas;

            for(let rowdash = 0; rowdash < aligned_row_group.length; ++rowdash){
                let row_elements_list = aligned_row_group[rowdash][0];
                let x_width_info = aligned_row_group[rowdash][1];
                let num_meas = row_elements_list.length;
                let reduced_meas_valid = this.resolveRowAlign(row_elements_list, param) != "expand" && base_num_meas > num_meas;

                if( param.optimize_type == 0){
                    this.optimizeType0(row_elements_list, x_width_info, total_width);
                }else if( param.optimize_type == 1){
                    this.optimizeType1(row_elements_list, x_width_info, total_width,
                        num_meas, base_num_meas, reduced_meas_valid);
                }else if(param.optimize_type == 2){
                    this.optimizeType2(row_elements_list, x_width_info, total_width, 
                        num_meas, base_num_meas, reduced_meas_valid, param.opt2_room_dist, param);
                }else if(param.optimize_type == 3){
                    this.optimizeType3(row_elements_list, x_width_info, total_width, 
                        num_meas, base_num_meas, reduced_meas_valid, param);
                }else if(param.optimize_type == 4){
                    this.optimizeType4(row_elements_list, x_width_info, total_width, 
                        num_meas, base_num_meas, reduced_meas_valid, param.opt2_room_dist, param);
                }else{
                    throw ("Invalid optimize type");
                }
            }

            row = group_ret.next_row;
        }
        
        if(param.vertical_align){
            let row = 0;
            
            while (row < reharsal_x_width_info.length){
                let group_ret = this.collectForwardAlignedRowGroup(reharsal_x_width_info, row, param);
                let same_nmeas_row_group = group_ret.group;
                let num_meas = group_ret.base_num_meas;

                // Withing the group above, search for the groups for which alternation extension condition is met

                // Take maximum of each column, and check if total width wider than paper width
                // Make virtual combined row having : 
                //    Fixed width = max( fixed width of all rows in correspoding column )
                let max_measure_widths = new Array(num_meas).fill(0); 

                // In case the row with less measures than other rows exists,
                // mapping of measure index is not a simple 1:1 relation.
                // This function is to map the global measure index to local measure index
                // TODO : More clean code ...
                let rowdash;
                for(rowdash=0; rowdash<same_nmeas_row_group.length; ++rowdash){
                    let dammy_max_measure_widths = new Array(num_meas).fill(0);

                    let x_width_info = same_nmeas_row_group[rowdash][1];
                    let row_elements_list = same_nmeas_row_group[rowdash][0];
                    for(let mi=0; mi < num_meas; ++mi){
                        let mi_ref = this.getAlignedMeasureRefIndex(mi, row_elements_list, num_meas, param);
                        if(mi_ref == null){
                            // corresponding measure does not exist : inherit current max value
                            dammy_max_measure_widths[mi] = max_measure_widths[mi];
                            continue;
                        }
                        dammy_max_measure_widths[mi] = Math.max(x_width_info[mi_ref].measure_width, max_measure_widths[mi]);
                    }

                    let dammy_total_max_measure_width = dammy_max_measure_widths.reduce((acc,e)=>acc+e); // This is always >= total_width except reduced measure with left/right align is under analysis.
                    
                    // Nomralize so that total width does not surpass total_width.
                    // In case only reduced measure row is under analysis and dammy_total_max_measure_width is less than total_width,
                    // do nothiing.  
                    for(let mi=0; mi < num_meas; ++mi)
                        dammy_max_measure_widths[mi] = dammy_max_measure_widths[mi] / 
                            dammy_total_max_measure_width * 
                            Math.min(total_width, dammy_total_max_measure_width);

                    // If there is at least one measure which does not meet alternate threshold, then do not include rowdash
                    let all_meets_thread = true;
                    if(rowdash == 0){
                        // First row is always fixed.
                    }else{
                        // For the case of 2 and more rows. Judge if combined rows meets the criteria.
                        for(let rowdash2 = 0; rowdash2 <= rowdash; ++rowdash2){
                            for(let mi=0; mi < num_meas; ++mi){
                                let mi_ref = this.getAlignedMeasureRefIndex(mi, same_nmeas_row_group[rowdash2][0], num_meas, param);
                                if(mi_ref == null) continue;
                                // Calculate alter ratio for this measure
                                let alter_ratio = same_nmeas_row_group[rowdash2][1][mi_ref].measure_width / 
                                    dammy_max_measure_widths[mi];
                                //if(Math.abs(1.0 - alter_ratio) > alter_thresh){
                                if(alter_ratio < (1-param.vertical_align_intensity)){ // only check how much the width is narrowed. Expanding case is not checked.
                                    all_meets_thread = false;
                                    break;
                                }
                            }
                            if(all_meets_thread == false)
                                break;
                        }
                    }

                    if(all_meets_thread){
                        max_measure_widths = dammy_max_measure_widths;
                    } else{
                        break;
                    }
                }

                // Here rowdash means number of actually grouped rows
                let act_num_grouped_rows = rowdash;

                //console.log("max_fixed_widths :");
                //console.log(max_measure_widths);
               
                //let max_measure_widths = new Array(num_meas).fill(0);
                // room per froom with maximum fixed with only

                // Then, at last, calculate the rooms for each row and measure
                for(rowdash=0; rowdash<act_num_grouped_rows; ++rowdash){
                    let x_width_info = same_nmeas_row_group[rowdash][1];
                    let row_elements_list = same_nmeas_row_group[rowdash][0];
                    for(let mi=0; mi < num_meas; ++mi){
                        let mi_ref = this.getAlignedMeasureRefIndex(mi, row_elements_list, num_meas, param);
                        if(mi_ref == null) continue;
                        let m = row_elements_list[mi_ref];
                        let intra_meas_room_dist = 1;
                        if(intra_meas_room_dist==0){
                            // Type 0 : This is no good appropach as all waste the decision in previous stage
                            let room_per_elem = (max_measure_widths[mi] - x_width_info[mi_ref].meas_fixed_width) /
                                x_width_info[mi_ref].meas_num_flexible_rooms; 
                            
                            m.renderprop.room_per_elem = new Array(x_width_info[mi_ref].meas_num_flexible_rooms).fill(room_per_elem);
                        }else if(intra_meas_room_dist==1){
                            // Type 1 : Proportional to fixed width
                            let delta_total_room = (max_measure_widths[mi] - x_width_info[mi_ref].measure_width);

                            m.renderprop.room_per_elem = m.renderprop.room_per_elem.map((r,ii)=>{
                                let f_ratio = x_width_info[mi_ref].body_fixed_width_details[ii] / x_width_info[mi_ref].body_fixed_width;
                                return r + delta_total_room * f_ratio;
                            });
                        }else if(intra_meas_room_dist==2){
                            // Constant offset approach
                            let delta = (max_measure_widths[mi] - x_width_info[mi_ref].measure_width) /
                                x_width_info[mi_ref].meas_num_flexible_rooms;

                            m.renderprop.room_per_elem = m.renderprop.room_per_elem.map(r=>r+delta);
                            
                        }
                        m.renderprop.total_room = (max_measure_widths[mi] - x_width_info[mi_ref].meas_fixed_width);
                        m.renderprop.measure_width = max_measure_widths[mi];
                        m.renderprop.meas_fixed_width = x_width_info[mi_ref].meas_fixed_width; // Actually this is already set
                        m.renderprop.body_fixed_width = x_width_info[mi_ref].body_fixed_width;
                        m.renderprop.meas_num_flexible_rooms = x_width_info[mi_ref].meas_num_flexible_rooms;
                    }
                }
                // Set left margin in case it is needed.
                for(rowdash=0; rowdash<act_num_grouped_rows; ++rowdash){
                    let row_elements_list = same_nmeas_row_group[rowdash][0];
                    let row_total_width = 0;
                    for(let mi=0; mi < row_elements_list.length; ++mi){
                        row_total_width += max_measure_widths[mi + (max_measure_widths.length-row_elements_list.length)];
                    }
                    let m = row_elements_list[0];
                    if(this.resolveRowAlign(row_elements_list, param) == "right"){
                        m.renderprop.left_margin =  total_width - row_total_width;
                    }
                }

                row = group_ret.next_row;
                if(act_num_grouped_rows <= 0){
                    throw "Something wrong with the code";
                }
            }
        }

        if(param.inner_vertical_align){
            // Further align inside the measure
            let row = 0;
            while (row < reharsal_x_width_info.length){
                let row_elements_list = reharsal_x_width_info[row][0];
                let x_width_info = reharsal_x_width_info[row][1]; // For number of measures
                row_elements_list.forEach((m,mi)=>{
                    let ex = x_width_info[mi].all_fixed_width_details;
                    let W = m.renderprop.measure_width; // Total measure width
                    let L = m.renderprop.meas_num_flexible_rooms; // Num flex elements
                    let flex_n = 0;
                    let local_x = 0;
                    let flex_x_cand  = new Array(L);
                    let room_force = new Array(L);
                    let flex_ref_x = new Array(L);
                    ex.forEach((exi, i)=>{
                        if(exi.type == "fixed"){
                            local_x += exi.f;
                        }else{
                            flex_ref_x[flex_n] = W / L * flex_n; // Reference position
                            if(flex_n == 0){
                                flex_x_cand[flex_n] = Math.max(local_x, flex_ref_x[flex_n]);
                            }else{
                                flex_x_cand[flex_n] = flex_ref_x[flex_n];
                                room_force[flex_n-1] = flex_x_cand[flex_n] - local_x;
                            }
                            local_x = flex_x_cand[flex_n] + exi.f;
                            ++flex_n;
                        }
                    });
                    room_force[L-1] = W - local_x;
                    // validation
                    // eslint-disable-next-line no-constant-condition
                    if(false){
                        console.log("Inner vertical vlaidation : ");
                        console.log("Total measure width : " + (ex.map(e=>e.f).reduce((p,v)=>p+v)+room_force.reduce((p,v)=>p+v) )+ " vs " + W);
                        console.log("Total fixed width : " + ex.map(e=>e.f).reduce((p,v)=>p+v) + " vs " + m.renderprop.meas_fixed_width);
                        console.log("Body fixed width : " + ex.filter(e=>e.type=="flex").map(e=>e.f).reduce((p,v)=>p+v) + " vs " + m.renderprop.body_fixed_width);
                        console.log("Total room : " + room_force.reduce((p,v)=>p+v) + " vs " + m.renderprop.total_room);
                    }

                    let org_room = m.renderprop.room_per_elem;


                    // Serach maximum compressed element after forncing
                    let Tc_min = 1000000;
                    let Tc_max = -1000000;
                    let Tc_org_min = 1000000;
                    let Tc_org_max = -1000000;
                    for(let l = 0; l < L; ++l){
                        let f = x_width_info[mi].body_fixed_width_details[l];
                        let c = ( room_force[l] + f ) / f;
                        Tc_min = Math.min(c, Tc_min);
                        Tc_max = Math.max(c, Tc_max);
                        let corg = ( org_room[l] + f ) / f;
                        Tc_org_min = Math.min(corg, Tc_org_min);
                        Tc_org_max = Math.max(corg, Tc_org_max);
                        
                    }

                    //let Tc = 1.0 - param.inner_vertical_align_intensity; 
                    let HALF_INT_COMP = 1.0; // S
                    let ZERO_INT_COMP = Math.max(Tc_max, Tc_org_max); // L
                    //let Tc = HALF_INT_COMP * ( 1/param.inner_vertical_align_intensity - 1);
                    let denom = (ZERO_INT_COMP - 2 * HALF_INT_COMP);
                    let c = HALF_INT_COMP / denom;
                    let b = -HALF_INT_COMP * ZERO_INT_COMP / denom;
                    let a = ZERO_INT_COMP * HALF_INT_COMP * (ZERO_INT_COMP - HALF_INT_COMP) / denom / denom;
                    let Tc = a/(Number(param.inner_vertical_align_intensity)+c)+b;

                    // Determining optimum alpha
                    let max_widened = -10000000;
                    let min_narrowed = 1000000;
                    for(let l = 0; l < L; ++l){
                        let f = x_width_info[mi].body_fixed_width_details[l];
                        let rorg = org_room[l];
                        let rforce = room_force[l];
                        let diff = rforce - rorg;
                        diff = Math.abs(diff) < 0.1 ? Math.sign(diff)*0.001 : diff; // To avoid 0 division
                        let alpha_d = ((Tc - 1.0) * f - rorg) / diff;
                        //console.log("Inner vertical alignment : " + diff.toFixed(2) + "/" +alpha_d.toFixed(2));
                        // To cater for 
                        if(diff >= 0){
                            // widended
                            max_widened = Math.max(max_widened, alpha_d);
                        }else{
                            // narrowened
                            min_narrowed = Math.min(min_narrowed, alpha_d);
                        }
                    }

                    //console.log("Max widended alpha = " + max_widened + ", Min narrowened alpha = " + min_narrowed);

                    let alpha = 1.0;
                    if(max_widened > min_narrowed){
                        // Cannot not meet requirement for all elements, end up with alpha = 0.0 : Do nothing
                        alpha = 0.0;
                        //console.log("Inner vertical alignment : not all meets requirement : alpha = " + alpha.toFixed(2));
                    }else{
                        alpha = Math.max(0, Math.min(min_narrowed, 1));
                        //console.log("Inner vertical alignment : all meets requirement : alpha = " + alpha.toFixed(2));
                    }

                    for(let l = 0; l < L; ++l){
                        m.renderprop.room_per_elem[l] = alpha * room_force[l] + (1 - alpha) * org_room[l];

                        let c = (x_width_info[mi].body_fixed_width_details[l] + m.renderprop.room_per_elem[l]) /
                            x_width_info[mi].body_fixed_width_details[l];
                        //console.log("c["+l+"]="+c.toFixed(2));
                    }
                });
                ++row;
            }
        }
    }

    mergeParam(param, additional_param, takemax=false){
        // Important to do this before merging, otherwise the offset_l|r|b|t value already configured remains to be used.
        this.setoffsetparam(additional_param);

        for(const [param_key, param_value] of Object.entries(additional_param)){
            if(param_key.includes("margin") && takemax){
                param[param_key] = Math.max(param[param_key], param_value);
            }else{
                param[param_key] = param_value;
            }
        }

        // In case, no offset specifieed in additional_param, this still needed.
       this.setoffsetparam(param);
    }

    /**
     * The font size that fits `text` in `width`: smaller (down to 40%) when it's wider, so a long
     * title or footer stays on the page instead of running off both sides. Only when drawing:
     * the measuring pass (stage 1) reserves the full size's height, which a smaller size fits in.
     */
    fittedFontSize(canvas, text, fsize, width, draw, opt){
        if(!draw || !(width > 0)) return fsize;
        let measured = graphic.canvasText(canvas, 0, 0, text, fsize, "lt", null, true, opt).width;
        if(!(measured > width)) return fsize;
        return Math.max(fsize * 0.4, fsize * width / measured);
    }

    /**
     * Runs `draw` with the ink of `role` on `paper`, and puts the ink back after: lines, text and
     * music glyphs drawn meanwhile are that colour. A role with no colour draws in the ink as it is.
     */
    inked(paper, role, draw) {
        const color = this.role_colors && this.role_colors[role];
        if (!color) return draw();
        const ctx = paper.getContext("2d");
        const fill = ctx.fillStyle;
        const stroke = ctx.strokeStyle;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        try {
            return draw();
        } finally {
            ctx.fillStyle = fill;
            ctx.strokeStyle = stroke;
        }
    }

    /**
     * A line of the header in the letter case `caps` names: as written, all capitals, or small
     * capitals (capitals at `fsize`, what is written lower case as capitals at 78% of it, all
     * standing on one line). Its top is at `y`. Drawn (not `measure`) it is made smaller, down to
     * 40%, to fit `width`. Returns what canvasText does: width, height, bb.
     */
    headerText(canvas, x, y, text, fsize, align, measure, opt, caps, width){
        text = String(text);
        if(caps !== "small"){
            if(caps === "upper") text = text.toUpperCase();
            return graphic.canvasText(canvas, x, y, text,
                this.fittedFontSize(canvas, text, fsize, width, !measure, opt), align, null, measure, opt);
        }
        const runs = [];
        for(const ch of text){
            const upper = ch.toUpperCase();
            const scale = ch !== upper ? 0.78 : 1;
            const last = runs[runs.length - 1];
            if(last && last.scale === scale) last.text += upper;
            else runs.push({ text: upper, scale: scale });
        }
        const widthAt = (size) => runs.reduce((sum, r) => {
            r.w = graphic.canvasText(canvas, 0, 0, r.text, size * r.scale, "lt", null, true, opt).width;
            return sum + r.w;
        }, 0);
        let size = fsize;
        let total = widthAt(size);
        if(!measure && width > 0 && total > width){
            size = Math.max(fsize * 0.4, fsize * width / total);
            total = widthAt(size);
        }
        // A capital's height: the measuring pass reserves the full size's, which a fitted one is within.
        const height = graphic.canvasText(canvas, 0, 0, "D", size, "lt", null, true, opt).height;
        const left = align[0] === "c" ? x - total / 2 : align[0] === "r" ? x - total : x;
        if(!measure){
            let cx = left;
            const raw = Object.assign({}, opt, { raw: true });
            runs.forEach((r) => {
                graphic.canvasText(canvas, cx, y + height, r.text, size * r.scale, "la", null, false, raw);
                cx += r.w;
            });
        }
        return { width: total, height: height, bb: new graphic.BoundingBox(left, y, total, height) };
    }

    drawheader(canvas, param, stage, x, width, track){
        let max_header_height = 0;

        // Title
        if(track.getVariable("TITLE")){
            let ri = this.inked(canvas, "title", () => this.headerText(
                canvas,
                x + width / 2,
                param.y_title_offset,
                track.getVariable("TITLE"),
                param.title_font_size,
                "ct",
                stage==1, {font:param.title_font}, param.title_caps, width
            ));

            max_header_height = Math.max(max_header_height, param.y_title_offset + ri.height);

            this.hitManager.add(canvas, ri.bb, track.getVariableObject("TITLE"));
        }

        // Sub Title
        if (track.getVariable("SUB_TITLE")){
            let ri = this.inked(canvas, "subtitle", () => graphic.canvasText(
                canvas,
                x + width / 2,
                param.y_subtitle_offset,
                track.getVariable("SUB_TITLE"),
                this.fittedFontSize(canvas, track.getVariable("SUB_TITLE"), param.subtitle_font_size, width, stage == 2, {font:param.subtitle_font}),
                "ct",
                null, stage==1, {font:param.subtitle_font}
            ));

            max_header_height = Math.max(max_header_height, param.y_subtitle_offset + ri.height);

            this.hitManager.add(canvas, ri.bb, track.getVariableObject("SUB_TITLE"));
        }

        // Artist
        if(track.getVariable("ARTIST")){
            let ri = this.inked(canvas, "artist", () => this.headerText(
                canvas,
                x + width,
                param.y_artist_offset,
                track.getVariable("ARTIST"),
                param.artist_font_size,
                "rt",
                stage==1, {font:param.artist_font}, param.artist_caps, 0
            ));

            max_header_height = Math.max(max_header_height, param.y_artist_offset + ri.height);

            this.hitManager.add(canvas, ri.bb, track.getVariableObject("ARTIST"));
        }

        return max_header_height;
    }

    async renderImpl(track, rparam) {

        // parameter constructing. Parameter applicability order: Embeded track variable > Parameter specifed in render() call > Parameter specified in constructor
        let param =  common.deepcopy(this.init_param);

        // Merge parameter specified by render() call
        this.mergeParam(param, rparam, false);

        // firstly, merge global PARAM specified in the source.
        if(track.getVariable("PARAM")){
            this.mergeParam(param, track.getVariable("PARAM"), false); // Merge to defaul param
        }

        let page_width = param.paper_width / param.text_size / param.ncol;
        var page_content_width = page_width - ( param.x_offset_left + param.x_offset_right );

        var show_footer = track.getVariable("SHOW_FOOTER") == "YES";

        // Music context
        var music_context = {
            accidental_info: {},
            key_info: {},
            time_info: {},
            tie_info: {
                rs_prev_coord: null,
                rs_prev_draw_scale: 1.0,
                rs_prev_meas: null,
                rs_prev_has_tie: false,
                rs_prev_tie_paper: null,
                prev_has_tie: false
            },
            pos_in_a_measure: 0,

            cumal_block_duration: 0, // Culmative duration of this blaken block.
            first_li: null, // length indicator of the first element amongcurrently stored elements. This shall be non-null other than first state
            in_tuplet: false // tuplet mode or not
        };
        // The key the chart is shown in: its signature goes on every row with pitched notes, and
        // when that is not the key it is written in, the notes are shown moved (signature.js).
        const keys = track.getKey();
        const written_key = keys.originalKey;
        const shown_key = typeof keys.key === "string" && /^\s*[A-G]/.test(keys.key) ? keys.key : written_key;
        music_context.signature_count = signatureCount(shown_key);
        // (Plain data: the context is copied for the measuring pass.)
        music_context.shown_keys = shown_key !== written_key ? { from: written_key, to: shown_key } : null;

        let meas_row_list = [];
        // Firstly, just split with new lines
        let accum_block_id = 0;
        let meas_row = [];
        let meas_row_rg_ids = [];
        let meas_row_block_ids = [];

        let reharsal_groups = track.childNodes.filter(e=>e instanceof common.RehearsalGroup);

        if(param.row_gen_mode == "default"){
            for (let i = 0; i < reharsal_groups.length; ++i) {
                let rg = reharsal_groups[i];
                let blocks = rg.childNodes.filter(e=>e instanceof common.Block);
                for (var bi = 0; bi < blocks.length; ++bi) {
                    var block_measures = blocks[bi].childNodes.filter(e=>e instanceof common.Measure);
                    for (var ml = 0; ml < block_measures.length; ++ml) {
                        var m = block_measures[ml];
                        if(m.raw_new_line){
                            meas_row_list.push({
                                meas_row: meas_row,
                                meas_row_rg_ids: meas_row_rg_ids,
                                meas_row_block_ids: meas_row_block_ids
                            });
                            meas_row = [];
                            meas_row_rg_ids = [];
                            meas_row_block_ids = [];
                        }
                        meas_row.push(m);
                        meas_row_rg_ids.push(i);
                        meas_row_block_ids.push(accum_block_id);
                    }
                    if(meas_row.length > 0){
                        meas_row_list.push({
                            meas_row: meas_row,
                            meas_row_rg_ids: meas_row_rg_ids,
                            meas_row_block_ids: meas_row_block_ids
                        }); 
                        meas_row = [];
                        meas_row_rg_ids = [];
                        meas_row_block_ids = [];
                    }
                    accum_block_id++;
                    
                }
            }
            // If there is inline rehearsal group, then combine the last row of the 
            // last rehearsal group  and first row of the rehearsal group
            // tmp variable : shallow copy of meas_row_list
            let meas_row_list_inv = meas_row_list.slice().reverse();
            for (let i = 0; i < reharsal_groups.length; ++i) {
                let rg = reharsal_groups[i];
                if(rg.inline){
                    let dst_idx = meas_row_list_inv.findIndex(e=>{return e.meas_row_rg_ids.includes(i-1);});
                    dst_idx = meas_row_list.length - 1 - dst_idx; // Convert to index for non-inversed array
                    let src_idx = meas_row_list.findIndex(e=>{return e.meas_row_rg_ids.includes(i);});
                    let dst = meas_row_list[dst_idx];
                    let src = meas_row_list[src_idx];
                    dst.meas_row = dst.meas_row.concat(src.meas_row);
                    dst.meas_row_rg_ids = dst.meas_row_rg_ids.concat(src.meas_row_rg_ids);
                    dst.meas_row_block_ids = dst.meas_row_block_ids.concat(src.meas_row_block_ids);
                    meas_row_list.splice(src_idx, 1); // Delete the first row
                    meas_row_list_inv = meas_row_list.slice().reverse();
                }
            }
        }else if(param.row_gen_mode == "constant_n_meas"){
            for (let i = 0; i < reharsal_groups.length; ++i) {
                let rg = reharsal_groups[i];
                let blocks = rg.childNodes.filter(e=>e instanceof common.Block);
                for (let bi = 0; bi < blocks.length; ++bi) {
                    let block_measures = blocks[bi].childNodes.filter(e=>e instanceof common.Measure);
                    for (let ml = 0; ml < block_measures.length; ++ml) {
                        let m = block_measures[ml];
                        meas_row.push(m);
                        meas_row_rg_ids.push(i);
                        meas_row_block_ids.push(accum_block_id);
                        if(meas_row.length == param.row_gen_n_meas){
                            meas_row_list.push({
                                meas_row: meas_row,
                                meas_row_rg_ids: meas_row_rg_ids,
                                meas_row_block_ids: meas_row_block_ids
                            });
                            meas_row = [];
                            meas_row_rg_ids = [];
                            meas_row_block_ids = [];
                        }
                    }
                }
            }
            if(meas_row.length > 0){
                meas_row_list.push({
                    meas_row: meas_row,
                    meas_row_rg_ids: meas_row_rg_ids,
                    meas_row_block_ids: meas_row_block_ids
                }); 
                meas_row = [];
                meas_row_rg_ids = [];
                meas_row_block_ids = [];
            }
        }

        // A row of written notes that is too wide for the page goes over as many rows as it needs.
        meas_row_list = this.wrapNotatedRows(track, meas_row_list, param, page_content_width, music_context);

        // Make y-strack elements, and mark the rehearsal mark position
        var y_stacks = [];
        let shared_row_param = null;

        let next_reharsal_group_index = 0;
        meas_row_list.forEach((e,i)=>{
            // eslint-disable-next-line no-constant-condition
            while(true){
                let meas_index = e.meas_row_rg_ids.findIndex(e=>e==next_reharsal_group_index);
                if(meas_index < 0) break;
                e.meas_row[meas_index].renderprop.rg_from_here = reharsal_groups[next_reharsal_group_index];
                ++next_reharsal_group_index;
            }

            let prev_measures = i > 0 ? meas_row_list[i-1].meas_row : null;
            let prev_measure = prev_measures ? prev_measures[prev_measures.length-1] : null;

            let next_measures = i < meas_row_list.length-1 ? meas_row_list[i+1].meas_row : null;
            let next_measure = next_measures ? next_measures[0] : null;

            // Determine params to be applied for this. 
            // As of now, 
            // A row with no PARAM of its own shares one copy of the parameters with the others
            // (copying them for every row was a good part of a render).
            const row_has_param = e.meas_row.some(m => m.getVariable("PARAM"));
            var param_for_row = row_has_param ? common.deepcopy(param) : (shared_row_param ??= common.deepcopy(param));
            let param_for_row_alt = false;
            e.meas_row.forEach(m=>{
                let mparam = m.getVariable("PARAM");
                if(mparam){
                    if(!param_for_row_alt){
                        this.mergeParam(param_for_row, common.deepcopy(mparam), false); // Overwrite 
                        param_for_row_alt = true;
                    }else{
                        this.mergeParam(param_for_row, common.deepcopy(mparam), true); // Update 
                    }
                    
                }
            });
                        
            y_stacks.push({
                type: "meas",
                height: 0,
                cont: e.meas_row,
                rg_ids : e.meas_row_rg_ids,
                block_ids : e.meas_row_block_ids,
                nm: next_measure,
                pm: prev_measure,
                param: param_for_row,
            });
        });

        // ---------------------
        // Stage 1 : Screening
        // ---------------------
        if (!this.memCanvas) {
            // Canvas on memory for screening
            // TODO : Canvas height 400 is enough ?
            this.memCanvas = graphic.createScratchCanvas();
            graphic.setupHiDPICanvas(
                this.memCanvas,
                param.paper_width / param.text_size,
                400 / param.text_size, /// 400 is dammy
                param.pixel_ratio,
                param.text_size
            );
        }
        graphic.setCanvasTextRenderConfig(this.memCanvas, this.text_render_config);

        let yse = y_stacks;

        let y_base_screening = 0;

        this.role_colors = resolveColors(param);

        let headerHeight = this.drawheader(this.memCanvas, param, 1, 0, 100, track); // x position, width is dammy, as only height information is important.
        if(headerHeight > 0){
            y_base_screening += headerHeight;
            y_base_screening += headerHeight > 0 ? param.section_margin_top : 0;
        }else{
            y_base_screening += param.y_offset_top;
        }

        let dammy_music_context = common.deepcopy(music_context); // Maybe not required ?

       let current_accum_block_id = 0;
       let reharsal_x_width_info = [];

       for (let pei = 0; pei < yse.length; ++pei) {
            // Loop each y_stacks

            if (yse[pei].type == "titles") continue;

            //let x = yse[pei].param.x_offset_left;

            if(!yse[pei].block_ids.includes(current_accum_block_id)){
               // Per block optimization
               this.determineRooms(yse[pei].param, reharsal_x_width_info, page_content_width);
               
               current_accum_block_id = yse[pei].block_ids[0]; // First block ID is the reference block id
               reharsal_x_width_info = [];
           }
           
           var row_elements_list = yse[pei].cont;
   
           // Screening music contexts and determine grouping in body elements
           // For each measure in this row
           for (let ml = 0; ml < row_elements_list.length; ++ml) {
               // measure object
               let m = row_elements_list[ml];
   
               let elements = this.classifyElements(m); // Too much call of calssify elements.
   
               // Grouping body elements which share the same balken
               let geret = this.determineBodyElementGrouping(elements.body);
   
               m.renderprop.body_grouping_info = geret;
           }

           const prevBlockIds = pei > 0 ? yse[pei - 1].block_ids : null;
           const currentFirstBlockId = yse[pei].block_ids[0];
           const previousLastBlockId = prevBlockIds ? prevBlockIds[prevBlockIds.length - 1] : null;
           const rowStartsBlock =
               currentFirstBlockId != null &&
               previousLastBlockId != null &&
               currentFirstBlockId !== previousLastBlockId;

           // y-screening is done in stage 2 as well : TODO : Make it once
           // Do it in the dammy position y = 0;
           var yprof = this.screeningYAreas(
               row_elements_list, 0, yse[pei].param, 
               yse[pei].cont[0].getVariable("SHOW_STAFF"), 
               yse[pei].cont[0].getVariable("REHARSAL_MARK_POSITION")=="Inner",
               yse[pei].pm,
               rowStartsBlock,
               false);
            
            // yprof.end.y means the row total height
            y_base_screening += yprof.end.y;

           // Screening x elements and determine the rendering policy for x-axis.
           var x_width_info = this.screeningzXAreas(
               track,
               0, // dammy x position as it is not a matter
               this.memCanvas,
               row_elements_list,
               yse[pei].pm,
               yse[pei].nm,
               yprof,
               yse[pei].param,
               dammy_music_context
           );
           reharsal_x_width_info.push([row_elements_list, x_width_info]);

           if(pei == yse.length - 1){
               // Per block optimization
               this.determineRooms(yse[pei].param, reharsal_x_width_info, page_content_width);
           }
       }
       y_base_screening += param.y_offset_bottom; // Here y_base_screening means the height of the total score if single page applied.
       if(show_footer) y_base_screening += param.y_footer_offset;

       // Release memCanvas
       graphic.releaseCanvas(this.memCanvas);
       this.memCanvas = null;
       
        // ----------------------
        // Stage 2 : Rendering
        // ----------------------

        let page_height = param.paper_height > 0 ? 
            param.paper_height / param.text_size / param.nrow :
            y_base_screening;

        let pageOffset = (pageidx)=>{
            let r = Math.floor( pageidx / param.ncol ) % param.nrow;
            let c = pageidx % param.ncol;
            //let page_width  = param.paper_width / param.text_size / param.ncol;
            //let page_height = param.paper_height / param.text_size / param.nrow;
            return {x: page_width * c, y: page_height * r};
        };

        let start_pageidx = this.context.pageidx;
        let page_origin = param.paper_height > 0 ? pageOffset(this.context.pageidx) : {x:0, y:0};

        if(this.context.pageidx % (param.ncol * param.nrow) == 0){
            let canvas = this.canvas;
            if (canvas == null) {
                canvas = await this.canvas_provider();
            }
            graphic.setupHiDPICanvas(
                canvas,
                param.paper_width / param.text_size, // Internally, canvas size is set to this value * zoom, then eventually equals to param.paper_height.
                (param.paper_height > 0 ? param.paper_height/param.text_size : y_base_screening),
                param.pixel_ratio,
                param.text_size
            );
            graphic.setCanvasTextRenderConfig(canvas, this.text_render_config);

            if(param.background_color)
                graphic.canvasRect(canvas, 0, 0, 
                    param.paper_width / param.text_size, 
                    (param.paper_height > 0 ? param.paper_height/param.text_size : y_base_screening), 
                    param.background_color);
            
            this.context.current_canvas = canvas;

            this.hitManager.setGlobalScale(param.text_size, param.text_size);

        }else if(this.context.current_canvas.zoom != param.text_size){
            // text_size is changed  from the previous score drawing. This can happen when ncol and/or nrow > 1
            // Only change the zooming configuration.
            graphic.setupHiDPICanvas(
                this.context.current_canvas,
                0, // not used
                0, // not used
                param.pixel_ratio,
                param.text_size,
                true
            );
            graphic.setCanvasTextRenderConfig(this.context.current_canvas, this.text_render_config);

            this.hitManager.setGlobalScale(param.text_size, param.text_size);
        }

        var y_base = page_origin.y;

        let max_header_height = this.drawheader(this.context.current_canvas, param, 2, page_origin.x + param.x_offset_left, page_content_width, track);
        if(max_header_height > 0){
            y_stacks.push({ type: "titles", height: (max_header_height + param.section_margin_top) });
            y_base += (max_header_height + param.section_margin_top);
        }else{
            y_base += param.y_offset_top;
        }

        let headerH = y_base - page_origin.y;
        this.hitManager.add(this.context.current_canvas, 
            new graphic.BoundingBox(0, page_origin.y - Math.max(0, 2-headerH),
            page_width, Math.max(2, headerH)),
            new common.GenericRow("HEADER", null));

        // `rows`: measure rows drawn on each page, so callers can avoid a lone row on a page.
        let pages = [{canvas:this.context.current_canvas, rows: 0}];
        // A repeat ending ([1.], [2.]) still open from an earlier bar (see renderMeasureRow).
        this.open_ending = null;

        for (let pei = 0; pei < yse.length; ++pei) {
            // Loop each y_stacks
            // eslint-disable-next-line no-empty
            if (yse[pei].type == "titles") {

            } else if (yse[pei].type == "meas") {
                let row_elements_list = yse[pei].cont;
                
                let ylimit = this.canvas_provider != null
                    ? page_origin.y + page_height - yse[pei].param.y_offset_bottom - (show_footer ? yse[pei].param.y_footer_offset : 0)
                    : null;
                
                const suppressSectionMargin =
                    y_base <= page_origin.y + yse[pei].param.y_offset_top + 0.001;
                const prevBlockIds = pei > 0 ? yse[pei - 1].block_ids : null;
                const currentFirstBlockId = yse[pei].block_ids[0];
                const previousLastBlockId = prevBlockIds ? prevBlockIds[prevBlockIds.length - 1] : null;
                const rowStartsBlock =
                    currentFirstBlockId != null &&
                    previousLastBlockId != null &&
                    currentFirstBlockId !== previousLastBlockId;
                let r = this.renderMeasureRow(
                    track,
                    page_origin.x + param.x_offset_left,
                    this.context.current_canvas,
                    row_elements_list,
                    yse[pei].pm,
                    yse[pei].nm,
                    y_base,
                    yse[pei].param,
                    yse[pei].cont[0].getVariable("REHARSAL_MARK_POSITION")=="Inner",
                    ylimit,
                    music_context,
                    rowStartsBlock,
                    suppressSectionMargin
                );
                if (!r) {
                    // Paper height is too low and even single row is not fit in
                    if(y_base == page_origin.y + yse[pei].param.y_offset_top){
                        throw "Paper height is too short to fit in single row";
                    }

                    // increment the page
                    ++this.context.pageidx;
                    page_origin = pageOffset(this.context.pageidx);
                    y_base = page_origin.y + yse[pei].param.y_offset_top;

                    if(this.context.pageidx % (param.ncol * param.nrow) == 0){
                        this.hitManager.commit(this.context.current_canvas);
                        this.context.current_canvas = await this.canvas_provider();
                        graphic.setupHiDPICanvas(
                            this.context.current_canvas,
                            yse[pei].param.paper_width / param.text_size,
                            yse[pei].param.paper_height / param.text_size,
                            param.pixel_ratio,
                            param.text_size
                        );
                        graphic.setCanvasTextRenderConfig(this.context.current_canvas, this.text_render_config);
                        
                        if(param.background_color)
                            graphic.canvasRect(this.context.current_canvas, 0, 0, 
                                param.paper_width / param.text_size, 
                                param.paper_height / param.text_size, 
                                param.background_color);
                    }

                    pages.push({canvas:this.context.current_canvas, rows: 0});

                    // try again next page
                    pei = pei - 1;
                } else {
                    if(r.rm_detected){
                        let rb = [row_elements_list[0], row_elements_list[row_elements_list.length-1]];
                        if(row_elements_list[0].renderprop.rg_from_here) rb[0] = row_elements_list[0].renderprop.rg_from_here;
                        this.hitManager.add(this.context.current_canvas, 
                            new graphic.BoundingBox(0, y_base, param.paper_width / param.text_size, r.mu_y - y_base),
                            new common.GenericRow("RM", rb));
                    }
                    this.hitManager.add(this.context.current_canvas, 
                        new graphic.BoundingBox(0, r.mu_y, param.paper_width / param.text_size, r.y_base - r.mu_y),
                        new common.GenericRow("BODY", [row_elements_list[0], row_elements_list[row_elements_list.length-1]]));
                    y_base = r.y_base;
                    pages[pages.length - 1].rows += 1;
                }
            }
        }

        if(show_footer){
            let songname = null;
            let title = track.getVariable("TITLE");
            let artist = track.getVariable("ARTIST");
            if(title){
                songname = title;
                if(artist) songname += "/" + artist;
            }

            //var score_width = param.paper_width / param.text_size / param.ncol;
            pages.forEach((page,l_pageidx)=>{
                // Page number footer
                page_origin = pageOffset(l_pageidx + start_pageidx);

                // "1/2" reads the same in every language ("1 of 2" was English on every chart);
                // page_of_format ("{page} of {pages}") puts it in words.
                let pageof = String(param.page_of_format || "{page}/{pages}")
                    .replace("{page}", String(l_pageidx + 1)).replace("{pages}", String(pages.length));
                let footerstr = (songname ? (songname + " - ") : "") + pageof;
                graphic.canvasText(
                    page.canvas,
                    page_origin.x + page_width / 2,
                    page_origin.y + page_height - param.y_footer_offset, 
                    footerstr,
                    this.fittedFontSize(page.canvas, footerstr, 12, page_width - param.x_offset_left - param.x_offset_right, true),
                    "ct"
                );
            });
        }

        // Increment for next session(if any)
        ++this.context.pageidx;
        
        this.hitManager.commit(this.context.current_canvas);

        return {
            pages: pages.slice() // a copy that stays an array (shallowcopy made it an object)
        };
    }

    screeningYAreas(row_elements_list, y_base, param, show_staff, 
        inner_reharsal_mark, prev_measure, row_starts_block=false, suppress_section_margin=false){

        var ycomps = ["rm", "mu","body","rs","ml","irm","end"];
        var yprof = {
            rm:    {detected:false, height: param.rm_area_height, margin:[param.rm_margin_top,  param.rm_margin_bottom]}, // Rhearsal mark if any
            mu:    {detected:false, height: param.mu_area_height, margin:[param.mu_margin_top,  param.mu_margin_bottom]},
            body:  {detected:true,  height: param.row_height,     margin:[param.margin_top,     param.margin_bottom]},
            rs:    {detected:false, height: param.rs_area_height, margin:[param.rs_margin_top,  param.rs_margin_bottom]},
            ml:    {detected:false, height: param.ml_row_height,  margin:[param.ml_margin_top,  param.ml_margin_bottom]},
            irm:   {detected:true,  height: param.row_margin,     margin:[0, 0]}, // Virtual row represeinting fixed inter-row margin
            end:   {detected:true,  height: 0,                    margin:[0, 0]} // Vitrual row representing start of end of row = start of next row
        };

        var lyric_rows = 0;

        //var draw_5line = false;
        // "SLASHES" shows the staff too: its bars carry a slash on each beat (Parser.fillSlashes).
        if (show_staff == "YES" || show_staff == "SLASHES") {
            yprof.rs.detected = true; 
        }

        // Screening of y-axis areas
        let rg_mark_detected = false;
        let fixed_mu_elem_detected = false;
        let pitches_detected = false; // written notes with pitches, which only a staff can show
        // How far the row's written notes reach above the staff's top line and below its bottom line, in steps.
        let steps_above = 0, steps_below = 0;
        const row_bottom_step = bottomLineStep(readClef(row_elements_list[0] && row_elements_list[0].getVariable ? row_elements_list[0].getVariable("CLEF") : null));
        const STEP_OF = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
        for (let ml = 0; ml < row_elements_list.length; ++ml) {
            var m = row_elements_list[ml];
            if(m.renderprop && 
               m.renderprop.rg_from_here &&
               m.renderprop.rg_from_here.name != "") // Anonymous rehearsal group is not rendered
               rg_mark_detected = true;

            for (let ei = 0; ei < m.childNodes.length; ++ei) {
                var e = m.childNodes[ei];
                if (
                    e instanceof common.ToCoda ||
                    e instanceof common.DalSegno ||
                    e instanceof common.DaCapo ||
                    e instanceof common.Fine
                ){
                    // Drawn in the mu row, above the chords, with or without a staff. With a
                    // staff they used to go in the chord row itself, on top of any chord late
                    // in the bar ("| Dm7b5:2. <:8 Ab:8 Bb:8 <D.S. al Coda> ||").
                    yprof.mu.detected = true;
                    fixed_mu_elem_detected = true;
                } else if(
                    e instanceof common.Coda ||
                    e instanceof common.Segno ||
                    e instanceof common.Comment ||
                    e instanceof common.LoopIndicator
                ){
                    yprof.mu.detected = true;
                    fixed_mu_elem_detected = true;
                } else if (e instanceof common.MeasureBoundary) {
                    yprof.ml.detected =
                    yprof.ml.detected ||
                        (e.times != null && (e.ntimes || e.times != 2));
                } else if (e instanceof common.Chord) {
                    yprof.rs.detected |= e.note_group_list !== null;
                    if (e.note_group_list !== null && e.note_group_list.some((ng) => ng.note_profiles)) pitches_detected = true;
                    if (e.note_group_list !== null) e.note_group_list.forEach((ng) => (ng.note_profiles || []).forEach((np) => {
                        const on_staff = STEP_OF[np.note.name] + 7 * (np.note.octave - 3) - row_bottom_step;
                        steps_above = Math.max(steps_above, on_staff - 8);
                        steps_below = Math.max(steps_below, -on_staff);
                    }));
                    if(e.exceptinal_comment && !e.isSyncopatedSource() ){
                        yprof.mu.detected = true;
                        fixed_mu_elem_detected = true;
                    }
                    if(e.lyric && !e.isSyncopatedSource() ){
                        yprof.ml.detected = true;
                        lyric_rows = Math.max(
                            e.lyric.lyric.split("/").length,
                            lyric_rows
                        );
                    }
                } else if (e instanceof common.Rest) {
                    if(e.exceptinal_comment){
                        yprof.mu.detected = true;
                        fixed_mu_elem_detected = true;
                    }
                } else if (e instanceof common.Lyric) {
                    throw "Illegal parsing";
                }
            }
        }
        // A staff is drawn only where it is needed or asked for: under a row with pitched notes,
        // which mean nothing without one, and under every row with "YES" (or "SLASHES", the old
        // way to write "YES" with %SHOW_SLASHES="YES"). Otherwise ("AUTO", the default, and "NO")
        // there is none, and written rhythm goes in the bar.
        const no_staff = !(show_staff == "YES" || show_staff == "SLASHES") && !pitches_detected;
        // Without a staff the row stays a plain row (barlines, time signature, simile marks and bare
        // rests in the bar row). A bar's written rhythm is drawn in the bar, without a staff, and
        // that bar's chord names go above it; so does a chord in a bar with a simile mark.
        const chord_with_simile = row_elements_list.some((m) =>
            m.childNodes.some((e) => e instanceof common.Simile) &&
            m.childNodes.some((e) => e instanceof common.Chord));
        yprof.rhythm_in_bar = no_staff && !!yprof.rs.detected;
        yprof.chords_lifted = no_staff && (!!yprof.rs.detected || chord_with_simile);
        // Barlines and what goes with them are drawn on the staff only when there is one.
        yprof.staff_frame = !!yprof.rs.detected && !yprof.rhythm_in_bar;
        // A row with pitched notes says what they are: a clef and the key's signature open it.
        yprof.signature = pitches_detected && yprof.staff_frame;
        // Notes that rise above the staff (with their accidentals and ties) would be drawn through
        // the chord names: the names stand that much higher. Notes far below get room under the staff.
        if (yprof.signature) {
            const half_space = param.rs_area_height / 8;
            if (steps_above > 0) yprof.rs.margin = [yprof.rs.margin[0] + (steps_above + 2) * half_space, yprof.rs.margin[1]];
            if (steps_below > 2) yprof.rs.margin = [yprof.rs.margin[0], yprof.rs.margin[1] + (steps_below - 2) * half_space];
        }
        if (yprof.chords_lifted) {
            yprof.body.margin = [param.margin_top + param.rhythm_chord_lift, param.margin_bottom];
        }
        if (yprof.rhythm_in_bar) {
            // The rhythm is in the bar row: under it, only what the stems overhang.
            yprof.rs.height = param.rhythm_room_below;
            yprof.rs.margin = [0, 0];
        }

        // Adjust mu area elements in case of RS area detected
        if(yprof.rs.detected){
            if(!fixed_mu_elem_detected){
                yprof.mu.detected = false; // Reset it !
            }
        }

        if(rg_mark_detected){
            if(inner_reharsal_mark){
                yprof.mu.detected = true; // In MU area
            }else{
                yprof.rm.detected = true; // dedecated rehardsal mark region
            }
        }

        const sectionMarginTop = (typeof param.section_margin_top === "number") ? param.section_margin_top : 0;
        if(row_starts_block &&
            prev_measure != null &&
            sectionMarginTop !== 0 &&
            !suppress_section_margin){
            y_base += sectionMarginTop;
        }

        // Calculate yposition  for each area
        for(let i = 0; i < ycomps.length; ++i){
            let name = ycomps[i];
            let prev = i>0 ? ycomps[i-1] : null;
            // Here y is the start of body element, not upper edge
            yprof[name].y = (i==0 ? y_base : 
                yprof[prev].y - yprof[prev].margin[0]
                + yprof[prev].whole_height
                + yprof[name].margin[0]);
            if(!yprof[name].detected){
                yprof[name].whole_height = 0;
            }else{
                if(name == "ml"){
                    yprof[name].whole_height = Math.max(1, lyric_rows) * yprof[name].height 
                        + yprof[name].margin[0] + yprof[name].margin[1]; // multiplied by lyric ros
                }else{
                    yprof[name].whole_height = yprof[name].height + yprof[name].margin[0] + yprof[name].margin[1];
                }
            }
        }

        yprof.lifted_chord_y = yprof.chords_lifted ? yprof.body.y - param.rhythm_chord_lift : yprof.body.y;
        // Where the rhythm is drawn, and with which settings. Its code works on a five-line staff
        // `height` tall from `y`, slashes on the middle line. In the bar that staff is only
        // imagined, around where the noteheads go.
        yprof.rs_draw = yprof.rhythm_in_bar
            ? {
                y: yprof.body.y + param.row_height / 2 + param.rhythm_drop - param.rs_area_height / 2,
                height: param.rs_area_height,
                param: Object.assign({}, param, { note_bar_length: param.rhythm_stem_length, rhythm_without_staff: true })
            }
            : { y: yprof.rs.y, height: yprof.rs.height, param: param };

        return yprof;
    }

    screeningzXAreas(
        track,
        x,
        paper,
        row_elements_list,
        prev_measure,
        next_measure,
        yprof,
        param,
        music_context
    ){
        var transpose = track.getVariable("TRANSPOSE");
        var half_type = track.getVariable("KEY_TYPE");
        var key = track.getVariable("KEY");

        let dammy_rs_area_height = 24; // any value is ok
        // The row's clef (%CLEF before the row, else the chart's): where its notes sit on the staff.
        music_context.clef = this.rowClef(track, row_elements_list);

        // Determine the width of each measure
        var x_width_info = []; // for number of measures

        for (let ml = 0; ml < row_elements_list.length; ++ml) {

            // Reset music context
            music_context.pos_in_a_measure = 0; // reset
            music_context.cumal_block_duration = 0;
            music_context.first_li = null;
            music_context.in_tuplet = false;
            // TODO : consider key infomration
            // TODO : consider tie
            // C3 -> 0x3C as 0 C-2 as index 0, G8 as 127(0x7F)
            // Under a signature, a note of the key needs no accidental of its own.
            music_context.accidental_info = yprof.signature ? signatureAccidentals(music_context.signature_count) : new Array(128).fill(0);

            // measure object
            let m = row_elements_list[ml];
            let meas_fixed_width = 0;
            var meas_num_flexible_rooms = 0;
            var all_fixed_width_details = [];
            var elements = this.classifyElements(m);
            let header_boundary_type = null;
            elements.header.forEach(e => {
                if (e instanceof common.MeasureBoundary) {
                    var pm = ml == 0 ? prev_measure : row_elements_list[ml - 1];
                    var ne = pm ? pm.childNodes[pm.childNodes.length - 1] : null;
                    let r = this.drawBoundary(
                        "begin",
                        ne,
                        e,
                        ml==0, //m.raw_new_line,
                        paper,
                        x,
                        0,
                        dammy_rs_area_height, // any value is OK
                        dammy_rs_area_height,
                        param,
                        false
                    );
                    meas_fixed_width += r.width;
                    all_fixed_width_details.push({type:"fixed", f:r.width});
                    e.renderprop = { w: r.width };
                    header_boundary_type = r.draw_type;
                    if (ml == 0 && yprof.signature) {
                        const sw = this.drawSignature(paper, 0, 0, param, music_context.signature_count, music_context.clef, false).width;
                        meas_fixed_width += sw;
                        all_fixed_width_details.push({type:"fixed", f:sw});
                    }
                } else if (e instanceof common.Time) {
                    let lead = this.timeSigGapAfterBoundary(header_boundary_type);
                    // Room for the wider of the two numbers: 12/8, 13/8 and x/16 have two digits.
                    let digits = Math.max(String(e.numer).length, String(e.denom).length);
                    let w = 12 + (digits - 1) * 8 + lead;
                    meas_fixed_width += w;
                    all_fixed_width_details.push({type:"fixed", f:w});
                    e.renderprop = { w: w, lead: lead };
                }
            });

            // (A staff with pitched notes: a little more, so a bar's first note stands clear of its barline.)
            const lead = param.header_body_margin + (yprof.signature ? param.note_lead : 0);
            meas_fixed_width += lead;
            all_fixed_width_details.push({type:"fixed",f:lead});

            var rberet = this.renderBodyElements(
                false, x, elements, 
                param, music_context, 
                yprof, 
                paper, 0, 
                0 /*meas_start_x*/, 
                m,
                1,
                transpose,
                half_type,
                key,
                0,
                0
            );
            meas_fixed_width += rberet.fixed_width;
            meas_num_flexible_rooms += rberet.num_flexible_rooms;
            all_fixed_width_details = all_fixed_width_details.concat(rberet.fixed_width_details);

            meas_fixed_width += param.body_footer_margin;
            all_fixed_width_details.push({type:"fixed",f:param.body_footer_margin});

            // Draw footer
            elements.footer.forEach(e => {
                if (e instanceof common.MeasureBoundary) {
                    var nm =
                        ml == row_elements_list.length - 1
                            ? next_measure
                            : row_elements_list[ml + 1];
                    var ne = nm ? nm.childNodes[0] : null;
                    let r = this.drawBoundary(
                        "end",
                        e,
                        ne,
                        ml == row_elements_list.length-1, //nm ? nm.raw_new_line : false,
                        paper,
                        x,
                        0,
                        dammy_rs_area_height,
                        dammy_rs_area_height,
                        param,
                        false
                    );

                    e.renderprop = { w: r.width };
                    meas_fixed_width += r.width;
                    all_fixed_width_details.push({type:"fixed", f:r.width});
                    // eslint-disable-next-line no-empty
                } else if (e instanceof common.Coda) {
                    // End-anchored musical signs do not reserve extra footer width in screening.
                } else if (e instanceof common.DaCapo) {
                    // eslint-disable-next-line no-empty
                } else if (e instanceof common.DalSegno) {
                    // eslint-disable-next-line no-empty
                } else if (e instanceof common.ToCoda) {
                    // eslint-disable-next-line no-empty
                } else if (e instanceof common.Fine) {
                }
            });

            x_width_info.push({
                meas_fixed_width:meas_fixed_width,
                body_fixed_width: rberet.fixed_width,
                body_fixed_width_details: rberet.fixed_width_details.map(e=>e.f),
                all_fixed_width_details: all_fixed_width_details,
                meas_num_flexible_rooms:meas_num_flexible_rooms});

        }

        return x_width_info;
    }

    renderBodyElements(
        draw, x, elements, 
        param, music_context, 
        yprof, 
        paper, _5lines_intv, 
        meas_start_x,
        m,
        x_global_scale,
        transpose,
        half_type,
        key,
        C7_width,
        y_body_or_rs_base,
        balken
    ){
        let fixed_width = 0;
        let fixed_width_details = []; // show be same as num_flexible_rooms
        let num_flexible_rooms = 0;

        const bar_has_simile = elements.body.some((e) => e instanceof common.Simile);

        /**
         * Explanation for scaling policy
         * In fumen, x-axis scaling is applied when there is no enough space to an element fit in without compressing it.
         * In case scaling is applied by getnContext("2d").scale funcation, developer should aware followings :
         *    1) The absolute position needs to be modified according to the applied scaling factor. 
         *       For example, scaling of 0.25 applied, to draw something at point 100 on the screen, you need to 
         *       draw it at 100/0.25 = 400. 
         *    2) Once scaling apply, you "don't" need to concious about how much of compression/widening is required 
         *       when to draw a grlyph. The system automatically scale it while your can write as if there is no scaling apply.
         *       That means no need to care about scaling in its drawing code.
         *       However, your need to be careful about the absolute point (see 1) if the actual position drawn is important.
         *       You don't need to be concious about the relative positions.
         *    3) Treatment of x-positions with differnt scalings.
         *       Length of W drawn with scaling S is corresponds to the length of W*S when no scaling applied or on screen length.
         *       The arithmetic opration of positions or widths should be always done among those scaling is not applied.
         *    4) Inter-connected drawing of elements with differnt scaling applies. e.g. balkens, ties.
         *       This is kind of the most difficult part. Rdnering engine needs to be concious about the difference.
         *       For the balken case, the fundamenta question is which scaling should be taken as a baseline ? 
         *       If balken needs to be drawn e.g. S=0.5 and S=1.0
         */

        var scale = function(fixed_per_elem, room_per_elem, only_estm = false){
            let draw_scale = (room_per_elem + fixed_per_elem)/fixed_per_elem;
            var new_room_per_elem = draw_scale < 1 ? 0          : room_per_elem;
            draw_scale       = draw_scale < 1 ? draw_scale : 1.0;
            var elem_width = fixed_per_elem * draw_scale + new_room_per_elem;
            if(!only_estm) paper.getContext("2d").scale(draw_scale, 1);
            return [draw_scale, elem_width];
        };

        var unscale = function(draw_scale){
            paper.getContext("2d").scale(1/draw_scale, 1);
        };

        if (elements.body.length == 0) {
            if(draw){
                let [draw_scale, elem_width] = scale(1 * param.base_font_size, m.renderprop.total_room);
                x += elem_width;
                unscale(draw_scale);
            }else{
                fixed_width += (1 * param.base_font_size);
                fixed_width_details.push({type:"flex", f:1 * param.base_font_size});
                num_flexible_rooms++;
            }
        }

        let this_group_start_index = 0; // used only for draw phase. Used for index room_per_elem.

        let body_grouping_info = m.renderprop.body_grouping_info;

        body_grouping_info.groupedBodyElems.forEach( (element_group, gbei) => {
            // Draw Rythm Slashes, first
             if (yprof.rs.detected && body_grouping_info.any_has_length) {

                let draw_scale = 1.0;
                let room_for_rs_per_elem = 0;
                let element_group_width = 0;
                let room_for_rs = 0;

                if(draw){

                    if(element_group.renderprop.based_on_rs_elem){
                        // Element group width is determined based on RS elements
                        for(let ei=0; ei<element_group.elems.length; ++ei)
                            room_for_rs += m.renderprop.room_per_elem[this_group_start_index+ei];
                        room_for_rs_per_elem = room_for_rs / element_group.elems.length; // TODO : Improve non constant div
                        
                        // Scaling for chord area.
                        [draw_scale, element_group_width] = scale(element_group.renderprop.cr_width , 
                            element_group.renderprop.rs_area_width + room_for_rs - element_group.renderprop.cr_width);

                        this_group_start_index += element_group.elems.length;
                    }else{
                        // Element group width is determined based on first chord element
                        room_for_rs = (element_group.renderprop.w + m.renderprop.room_per_elem[this_group_start_index]) 
                            - element_group.renderprop.rs_area_width; 
                        room_for_rs_per_elem = room_for_rs / element_group.elems.length;
                        
                        // Scaling for chord area.
                        [draw_scale, element_group_width] = scale(element_group.renderprop.cr_width , 
                            m.renderprop.room_per_elem[this_group_start_index]);
                    
                        this_group_start_index += 1;
                    }


                }
       
                var e0 = element_group.elems[0];
                let cr = {width:0};
                if (e0 instanceof common.Chord && !e0.isSyncopatedSource()) {
                    cr = this.renderChord(
                        draw, 
                        e0,
                        transpose,
                        half_type,
                        key,
                        paper,
                        x / draw_scale,
                        yprof.lifted_chord_y,
                        param,
                        C7_width
                    );

                    if(draw) this.hitManager.add(paper, cr.bb.scale(draw_scale,1), e0);

                    if (draw && e0.exceptinal_comment !== null) {
                        let r = this.renderChordComment(paper, x / draw_scale, yprof.mu.y + yprof.mu.height, e0.exceptinal_comment.comment, param);
                        this.hitManager.add(paper, r.bb.scale(draw_scale,1), e0.exceptinal_comment);
                    }
                    if (draw && e0.lyric !== null) {
                        var llist = e0.lyric.lyric.split("/");
                        for (var li = 0; li < llist.length; ++li) {
                            let r = graphic.canvasText(
                                paper,
                                x / draw_scale,
                                yprof.ml.y + li * param.ml_row_height,
                                llist[li],
                                param.base_font_size / 3,
                                "lt"
                            );
                            this.hitManager.add(paper, r.bb.scale(draw_scale,1), e0.lyric);
                        }
                    }

                } else { // Rest or Simile or SyncopatedSource chord
                    // Rest is drawn in render_rs_area function in RS area
                    cr = {width:0};
                    
                }

                if(draw){

                    // Unscale for chord area
                    unscale(draw_scale);

                    // Scale for RS area
                    // Estimation only and actual scaling will be done in the render_rs_area function and its callee
                    [draw_scale, element_group_width] = scale(
                        element_group.renderprop.rs_area_width,
                        room_for_rs, 
                        true); // Only estimation actual scaing not apply
                    
                    element_group.elems.forEach((ge) => {
                        if (ge instanceof common.Rest && ge.exceptinal_comment) ge.renderprop.comment_y_bottom = yprof.mu.y + yprof.mu.height;
                    });
                    let g = this.renderRsArea(
                        x, // does not scale, all the scaing things are processed inside this function
                        draw_scale,
                        element_group.elems,
                        paper,
                        yprof.rs_draw.y,
                        yprof.rs_draw.height,
                        meas_start_x, // NOTE : meas_start_x sould be irrespective of draw_scale.
                        music_context,
                        m,
                        yprof.rs_draw.param,
                        (draw_scale < 1 ? 0 : room_for_rs_per_elem), // on-screen coordinate
                        balken,
                        (gbei == body_grouping_info.groupedBodyElems.length-1)
                    );

                    x += element_group_width;

                    // unscale(draw_scale); // No need to unscale as all the scaling procedure is enclosed in the above function

                }else{
                    let rs_area_bounding_box = new graphic.BoundingBox();
                    // Only try to esimate using non-flag-balken drawer
                    let tmp_fixed_width_details = [];
                    element_group.elems.forEach(e=>{
                        let balken_element = this.generateBalkenElement(
                            e, x, yprof.rs_draw.height, music_context);
                        let r = this.drawRsAreaWithoutFlagBalken(
                            false, paper, yprof.rs_draw.param, e, balken_element, x, yprof.rs_draw.y, yprof.rs_draw.height);
                        e.renderprop.balken_element = balken_element;
                        rs_area_bounding_box.add_BB(r.bounding_box);
                        x += r.bounding_box.width();
                        tmp_fixed_width_details.push({type:"flex",f:r.bounding_box.width()});
                    });
                    let rs_area_width = rs_area_bounding_box.get().w;
                    // To select which (chord or RS area element) to be selected as a elemng group 
                    let choice = null;
                    if(param.master_elem_selection == "default"){
                        choice = rs_area_width > cr.width ? "rs" : "chord";
                    }else{
                        choice = param.master_elem_selection; // "rs" or "chord";
                    }
                    element_group.renderprop.w = choice == "rs"  ? rs_area_width : cr.width;
                    element_group.renderprop.cr_width = cr.width;
                    element_group.renderprop.rs_area_width = rs_area_width;
                    element_group.renderprop.based_on_rs_elem = (choice == "rs");
                    fixed_width += element_group.renderprop.w;
                    fixed_width_details = fixed_width_details.concat(choice == "rs" ? tmp_fixed_width_details : [{type:"flex",f:cr.width}] );
                    num_flexible_rooms += (choice == "rs" ? element_group.elems.length : 1);
                }

            } else{
                element_group.elems.forEach((e,ei)=>{
                    if (e instanceof common.Chord) {

                        let [draw_scale, elem_width] = [1.0, 0.0];
                        if(draw) [draw_scale, elem_width] =
                            scale(e.renderprop.w, m.renderprop.room_per_elem[this_group_start_index+ei]);
                        
                        let cr = this.renderChord(
                            draw,
                            e,
                            transpose,
                            half_type,
                            key,
                            paper,
                            x / draw_scale,
                            bar_has_simile ? yprof.lifted_chord_y : yprof.body.y,
                            param,
                            C7_width
                        );

                        if (draw && e.exceptinal_comment !== null && !e.isSyncopatedSource()) {
                            let r = this.renderChordComment(paper, x / draw_scale, yprof.mu.y + yprof.mu.height, e.exceptinal_comment.comment, param);
                            this.hitManager.add(paper, r.bb.scale(draw_scale,1), e.exceptinal_comment);
                        }
                        if (draw && e.lyric !== null && !e.isSyncopatedSource()) {
                            var llist = e.lyric.lyric.split("/");
                            for (var li = 0; li < llist.length; ++li) {
                                let r = graphic.canvasText(
                                    paper,
                                    x / draw_scale,
                                    yprof.ml.y + li * param.ml_row_height,
                                    llist[li],
                                    param.base_font_size / 3,
                                    "lt"
                                );
                                this.hitManager.add(paper, r.bb.scale(draw_scale,1), e.lyric);
                            }
                        }
                       if(draw){
                           x += elem_width;
                           unscale(draw_scale);
                           this.hitManager.add(paper, cr.bb.scale(draw_scale,1), e); // BBbox scaled to convert back to on-screen coordinate
                       }else{
                            e.renderprop.w = cr.width; // cr.bb.width(); TODO: Do not use bb.width as it only works for draw=True
                            fixed_width += e.renderprop.w;
                            fixed_width_details.push({type:"flex",f:e.renderprop.w});
                            num_flexible_rooms++;
                        }

                    } else if (e instanceof common.Rest) {

                        let [draw_scale, elem_width] = [1.0, 0.0];
                        if(draw) [draw_scale, elem_width] =
                            scale(e.renderprop.w, m.renderprop.room_per_elem[this_group_start_index+ei]);

                        let cr = this.renderRest(
                            e,
                            paper,
                            draw,
                            x / draw_scale,
                            y_body_or_rs_base,
                            "l",
                            yprof.staff_frame ? param.rs_area_height : param.row_height,
                            yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                            param
                        );
                        if (draw && e.exceptinal_comment) {
                            let r = this.renderChordComment(paper, x / draw_scale, yprof.mu.y + yprof.mu.height, e.exceptinal_comment.comment, param);
                            this.hitManager.add(paper, r.bb.scale(draw_scale,1), e.exceptinal_comment);
                        }
                        if(draw){
                            x += elem_width;
                            this.hitManager.add(paper, cr.bb.scale(draw_scale,1), e);
                            unscale(draw_scale);
                        }else{
                            e.renderprop.w = cr.bb.width();
                            fixed_width += e.renderprop.w;
                            fixed_width_details.push({type:"flex",f:e.renderprop.w});
                            num_flexible_rooms++;
                        }
                    } else if (e instanceof common.Simile) {

                        let [draw_scale, elem_width] = [1.0, 0.0];
                        if(draw) [draw_scale, elem_width] =
                            scale(e.renderprop.w, m.renderprop.room_per_elem[this_group_start_index+ei]);
                        
                        let cr = this.renderSimileMark(
                            draw,
                            paper,
                            x / draw_scale,
                            y_body_or_rs_base,
                            yprof.staff_frame ? param.rs_area_height : param.row_height,
                            yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                            e.numslash,
                            false,
                            "l"
                        );

                        if(draw){
                            x += elem_width;
                            this.hitManager.add(paper, cr.bb.scale(draw_scale,1), e);
                            unscale(draw_scale);
                        }else{
                            e.renderprop.w = cr.width;
                            fixed_width += e.renderprop.w;
                            fixed_width_details.push({type:"flex",f:e.renderprop.w});
                            num_flexible_rooms++;
                        }
                    } else if (e instanceof common.Space) {
                        let [draw_scale, elem_width] = [1.0, 0.0];
                        if(draw) [draw_scale, elem_width] =
                            scale(e.renderprop.w, m.renderprop.room_per_elem[this_group_start_index+ei]);
                        
                        if(draw){
                            this.hitManager.add(paper, 
                                new graphic.BoundingBox(x, yprof.body.y, e.renderprop.w, param.row_height),
                                e);
                            x += elem_width;
                            unscale(draw_scale);
                        }else{
                            let r = graphic.canvasText(paper, 0, 0, "M", 
                                param.base_font_size, "lt", 0.5*param.base_font_size, true, null); // width parameter needs to be aligned with chord rendering
                            e.renderprop.w = e.length * r.width;
                            fixed_width += e.renderprop.w;
                            fixed_width_details.push({type:"flex",f:e.renderprop.w});
                            num_flexible_rooms++;
                        }
                    }
                });

                if(draw) this_group_start_index += element_group.elems.length; // This count should be same as num_flexible_rooms;
            }
        });

        return {x:x, fixed_width:fixed_width, num_flexible_rooms:num_flexible_rooms, fixed_width_details:fixed_width_details};
    }
    
    determineBodyElementGrouping(body_elements){
        // First, guess chord duration here.
        // In current version, each chord in the measure is assumed to have the same duration.
        // TODO : Improve based on number of spaces or duration indication mark.
        let all_has_length = true;
        let any_has_length = false;
        let chord_name_str = null;
        let sum_length = 0;
        let rest_or_long_rests_detected = false;

        body_elements.forEach(function(e) {
            if(e instanceof common.Space) return;
            const has_len = e.note_group_list !== null;
            all_has_length &= has_len;
            any_has_length |= has_len;
            if (has_len)
                sum_length += e.note_group_list[0].lengthIndicator.length;
            rest_or_long_rests_detected |= e instanceof common.Rest;
        });

        const newGroup = () => ({ elems: [], groupedChordsLen: 0, renderprop: {} });
        var groupedBodyElems = [];

        if (body_elements.length > 0) groupedBodyElems.push(newGroup());
        var gbei = 0;

        // Grouping the chord and notes among which the x-axis rooms are shared
        // grouping is just done whether same chord is sahred.
        // If this measure starts with Rest/Simle, then following Rests and chord without chord 
        // name are regarded as in the same group.
        // IF this measure starts with Chord with no name, then folowing Rests/Similre and Chords 
        // with no names are grouped in the same group.
        body_elements.forEach((e, ei)  => {
            let this_chord_str = "";
            if(e instanceof common.Chord){
                this_chord_str = e.chord_name_str;
            }else{
                this_chord_str = ""; // Rests, Simile(in body) and Space are regarded as empty chord
            }
            if(chord_name_str === null) chord_name_str = this_chord_str;
            
            if (groupedBodyElems[gbei].elems.length == 0) {
                // Keep in the same group
            } else if (
                all_has_length &&
                (this_chord_str == chord_name_str ||
                 this_chord_str == "" && chord_name_str != "")
            ) {
                // Keep in the same group
            } else {
                // flush
                groupedBodyElems.push(newGroup());
                ++gbei;
                chord_name_str = this_chord_str;
            }

            groupedBodyElems[gbei].elems.push(e);
        });

        return {groupedBodyElems: groupedBodyElems, all_has_length:all_has_length, any_has_length:any_has_length};
    }


    /** Finishes an open repeat ending's bracket at `x`, with a closing tick for a 1st ending. */
    closeEnding(paper, x, with_tick) {
        const ending = this.open_ending;
        this.open_ending = null;
        if (!ending || ending.paper !== paper || x <= ending.sx) return;
        this.inked(paper, "repeat", () => {
            graphic.canvasLine(paper, ending.sx, ending.ly, x, ending.ly);
            if (with_tick) graphic.canvasLine(paper, x, ending.ly, x, ending.ly + ending.oy);
        });
    }

    renderMeasureRow(
        track,
        x,
        paper,
        row_elements_list,
        prev_measure,
        next_measure,
        y_base,
        param,
        inner_reharsal_mark,
        ylimit,
        music_context,
        row_starts_block=false,
        suppress_section_margin=false
    ) {
        var x_global_scale = track.getVariable("X_GLOBAL_SCALE");
        var transpose = track.getVariable("TRANSPOSE");
        var half_type = track.getVariable("KEY_TYPE");
        var key = track.getVariable("KEY");
        // The row's own %SHOW_STAFF (set just before it in the source) wins over the chart's, as it
        // does when the row is measured in stage 1; reading only the track's ignored it here.
        var show_staff = (row_elements_list[0] && row_elements_list[0].getVariable)
            ? row_elements_list[0].getVariable("SHOW_STAFF")
            : track.getVariable("SHOW_STAFF");

        music_context.clef = this.rowClef(track, row_elements_list);

        /* Reference reserved width for empty measures or chord symbol without base names*/
        var C7_width = 20;

        // interval of 5 lines
        var _5lines_intv = param.rs_area_height / (5 - 1);

        var yprof = this.screeningYAreas(row_elements_list, y_base, param, show_staff, 
            inner_reharsal_mark, prev_measure, row_starts_block, suppress_section_margin);
        
        var y_body_or_rs_base = yprof.staff_frame ? yprof.rs.y : yprof.body.y;
        // "(3 times)" goes under the barline, and under the stems that overhang the bar row.
        const below_barline = yprof.rhythm_in_bar ? yprof.rs.height : 0;
        var repeat_mark_y_base = yprof.mu.y + yprof.mu.height;


        // if ylimit is specified, and drawing region surpass that limit, do not render
        if (ylimit !== null && yprof.end.y > ylimit) {
            return null;
        }

        if(row_elements_list[0].renderprop.left_margin != null){
            x += row_elements_list[0].renderprop.left_margin;
        }

        // For each measure in this row
        for (let ml = 0; ml < row_elements_list.length; ++ml) {
            // measure object
            let m = row_elements_list[ml];

            let elements = this.classifyElements(m);

            var mh_offset = 0;

            var meas_base_x = x;

            // Reset music context
            music_context.pos_in_a_measure = 0; // reset
            music_context.cumal_block_duration = 0; 
            music_context.first_li = null;
            music_context.in_tuplet = false;
            // TODO : consider key infomration
            // TODO : consider tie
            // C3 -> 0x3C as 0 C-2 as index 0, G8 as 127(0x7F)
            // Under a signature, a note of the key needs no accidental of its own.
            music_context.accidental_info = yprof.signature ? signatureAccidentals(music_context.signature_count) : new Array(128).fill(0);

            // balken context inside a measure
            let balken = {
                groups: []
            };

            // Rehearsal group mark, only rendred when it has name
            if(m.renderprop && m.renderprop.rg_from_here && m.renderprop.rg_from_here.name != ""){

                let reharsal_group = m.renderprop.rg_from_here;

                let r = this.inked(paper, "section", () => graphic.canvasTextWithBox(
                    paper,
                    meas_base_x,
                    inner_reharsal_mark ? yprof.mu.y : yprof.rm.y,
                    param.reharsal_mark_caps === "upper" ? String(reharsal_group.name).toUpperCase() : reharsal_group.name,
                    param.reharsal_mark_font_size,
                    2, 
                    graphic.getCharProfile(param.reharsal_mark_font_size, null, paper.ratio, paper.zoom).height
                ));
                
                this.hitManager.add(paper, r.bb, reharsal_group);

                if(inner_reharsal_mark) mh_offset += (r.bb.width()+2);
            }

            for (var ei = 0; ei < elements.header.length; ++ei) {
                let e = elements.header[ei];
                if (e instanceof common.Coda) {
                    let r = this.drawCoda(
                        paper,
                        param,
                        meas_base_x + mh_offset,
                        yprof.mu.y + yprof.mu.height,
                        "lb",
                        e,
                        param.base_font_size
                    );
                    mh_offset += r.bb.width();
                    this.hitManager.add(paper, r.bb, e);
                } else if (e instanceof common.Segno) {
                    let r = this.drawSegno(
                        paper,
                        param,
                        meas_base_x + mh_offset,
                        yprof.mu.y + yprof.mu.height,
                        e,
                        param.base_font_size
                    );
                    mh_offset += r.width;
                    this.hitManager.add(paper, r.bb, e);
                } else if (e instanceof common.Comment) {
                    // If this comment is associated with a chord with exceptional comment, not rendered here.
                    if (!e.chorddep) {
                        let r = this.inked(paper, "comment", () => graphic.canvasText(
                            paper,
                            meas_base_x + mh_offset,
                            yprof.mu.y + yprof.mu.height,
                            e.comment,
                            param.base_font_size / 2,
                            "lb",
                            null,
                            null,
                            {font:param.annotation_font}
                        ));
                        mh_offset += r.width;
                        this.hitManager.add(paper, r.bb, e);
                    }
                } else if (e instanceof common.Lyric) {
                    // If this comment is associated with a chord with exceptional comment, not rendered here.
                    if (!e.chorddep) {
                        // Currently lyrics are only rendered for chord dependency case
                    }
                }
            } // Header loop

            let meas_start_x = x;
            let meas_start_x_actual_boundary = x;

            // Draw header
            // Clef, Key, Begin Boundary, Time(1st one) are included in this area
            elements.header.forEach(e => {
                if (e instanceof common.MeasureBoundary) {
                    var pm = ml == 0 ? prev_measure : row_elements_list[ml - 1];
                    var ne = pm ? pm.childNodes[pm.childNodes.length - 1] : null;
                    let r = this.drawBoundary(
                        "begin",
                        ne,
                        e,
                        ml == 0, //m.raw_new_line,
                        paper,
                        x,
                        y_body_or_rs_base,
                        yprof.staff_frame ? param.rs_area_height : param.row_height,
                        yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                        param,
                        true,
                        below_barline
                    );
                    m.renderprop.y = y_body_or_rs_base;
                    m.renderprop.sx = x;
                    m.renderprop.paper = paper;
                    x += e.renderprop.w;
                    meas_start_x_actual_boundary = r.actual_boundary;
                    if(r.bb) this.hitManager.add(paper, r.bb, e);
                    if(r.bb2) this.hitManager.add(paper, r.bb2, e);
                    if (ml == 0 && yprof.signature) {
                        x += this.drawSignature(paper, x, y_body_or_rs_base, param, music_context.signature_count, music_context.clef, true).width;
                    }
                } else if (e instanceof common.Time) {
                    let chord_str_height = graphic.getCharProfile(
                        param.base_font_size, null, paper.ratio, paper.zoom).height;
                    let row_height = yprof.staff_frame ? param.rs_area_height : param.row_height;
                    let cont_height = yprof.staff_frame ? param.rs_area_height : chord_str_height;
                    const rhythmProfile = (this.music_font_profile && this.music_font_profile.rhythm) || {};
                    const timeSigScale = (typeof rhythmProfile.timeSigScale === "number") ? rhythmProfile.timeSigScale : 1.0;
                    const timeSigLeftMargin = (typeof rhythmProfile.timeSigLeftMargin === "number") ? rhythmProfile.timeSigLeftMargin : 2;
                    const timeSigCenterYOffset = (typeof rhythmProfile.timeSigCenterYOffset === "number") ? rhythmProfile.timeSigCenterYOffset : 0;
                    let left_margin = timeSigLeftMargin + ((e.renderprop && e.renderprop.lead) || 0);
                    let timeSigCenterY = y_body_or_rs_base + row_height/2 + timeSigCenterYOffset;
                    let timeSigHeight = cont_height/2 * timeSigScale;
                    
                    // A number is drawn a digit at a time (the font has the ten digits, not 12 or 13):
                    // the narrower of the two is centred over the wider.
                    const glyphWidth = (bb) => bb.x[1] - bb.x[0];
                    const numberWidth = (n) => String(n).split("").reduce((sum, d) =>
                        sum + glyphWidth(graphic.canvasImage(paper, this.getMusicGlyph("uniE08"+d), 0, 0, null, timeSigHeight, "lt", false).bb), 0);
                    const numerW = numberWidth(e.numer), denomW = numberWidth(e.denom);
                    const widest = Math.max(numerW, denomW);
                    const drawNumber = (n, own_w, align) => {
                        let dx = x + left_margin + (String(e.numer).length === String(e.denom).length ? 0 : (widest - own_w) / 2);
                        let bb = null;
                        String(n).split("").forEach((d) => {
                            let r = graphic.canvasImage(paper, this.getMusicGlyph("uniE08"+d), dx, timeSigCenterY, null, timeSigHeight, align, true);
                            dx += glyphWidth(r.bb);
                            bb = bb ? bb.add_BB(r.bb) : r.bb;
                        });
                        return { bb: bb };
                    };
                    let rd = this.inked(paper, "time", () => drawNumber(e.numer, numerW, "lb"));
                    let rn = this.inked(paper, "time", () => drawNumber(e.denom, denomW, "lt"));
                    x += e.renderprop.w;
                    this.hitManager.add(paper, rd.bb.add_BB(rn.bb), e);
                }
            });

            let header_width = x - meas_start_x;

            x += param.header_body_margin + (yprof.signature ? param.note_lead : 0);

            // Draw body
            let rberet = this.renderBodyElements(
                true, x, elements, 
                param, music_context, 
                yprof, 
                paper, _5lines_intv, 
                meas_start_x,
                m,
                x_global_scale,
                transpose,
                half_type,
                key,
                C7_width,
                y_body_or_rs_base,
                balken);
            
            x = rberet.x;

            x += param.body_footer_margin;

            let footer_start_x = x;

            // Draw footer
            // End-of-measure marks (D.S., D.C., Fine, To Coda, Coda) are right-aligned to the
            // barline. Several in one measure stack leftwards in source order, last one
            // rightmost, so "<D.S. al Coda> ... <Coda>" reads "D.S. al Coda ⊕" instead of
            // drawing both at the same spot.
            const footer_mark_gap = 3;
            let pending_marks = [];
            const flushFooterMarks = (right_x) => {
                let rx = right_x;
                for (let pi = pending_marks.length - 1; pi >= 0; --pi) {
                    let e = pending_marks[pi];
                    let bb = this.drawFooterMark(paper, param, rx, repeat_mark_y_base, e);
                    this.hitManager.add(paper, bb, e);
                    rx -= bb.width() + footer_mark_gap;
                }
                pending_marks = [];
            };
            for (let ei = 0; ei < elements.footer.length; ++ei) {
                let e = elements.footer[ei];
                if (e instanceof common.MeasureBoundary) {
                    flushFooterMarks(x);
                    var nm =
                        ml == row_elements_list.length - 1
                            ? next_measure
                            : row_elements_list[ml + 1];
                    var ne = nm ? nm.childNodes[0] : null;
                    let r = this.drawBoundary(
                        "end",
                        e,
                        ne,
                        ml == row_elements_list.length-1, //nm ? nm.raw_new_line : false,
                        paper,
                        x,
                        y_body_or_rs_base,
                        yprof.staff_frame ? param.rs_area_height : param.row_height,
                        yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                        param,
                        true,
                        below_barline
                    );

                    m.renderprop.ex = x;
                    x += e.renderprop.w;
                    if(r.bb) this.hitManager.add(paper, r.bb, e);
                    if(r.bb2) this.hitManager.add(paper, r.bb2, e);
                } else if (
                    e instanceof common.Coda ||
                    e instanceof common.DaCapo ||
                    e instanceof common.DalSegno ||
                    e instanceof common.ToCoda ||
                    e instanceof common.Fine
                ) {
                    pending_marks.push(e);
                } else {
                    throw "Unkown instance of footer elements";
                }
            }
            flushFooterMarks(x);

            let footer_width = x - footer_start_x;

            var meas_end_x = x;

            // Draw Upper and Lower Signs
            for (let ei = 0; ei < elements.measure_wide.length; ++ei) {
                let e = elements.measure_wide[ei];
                if (e instanceof common.LoopIndicator) this.inked(paper, "repeat", () => {
                    let bb = new graphic.BoundingBox();
                    var oy = 12;
                    var ly = yprof.body.y - 2 - oy - (yprof.chords_lifted ? param.rhythm_ending_raise : 0);
                    var sx = meas_start_x_actual_boundary;
                    // The bracket runs on over the following bars, to the ending's repeat
                    // sign (or the next ending, or a double/final bar): drawn below, after
                    // each bar. It used to cover only this bar.
                    if (this.open_ending) this.closeEnding(paper, sx - 3, false);
                    graphic.canvasLine(paper, sx, ly, sx, ly + oy);
                    bb.add(sx, ly+oy);
                    bb.add(sx + 10, ly);
                    this.open_ending = { paper: paper, sx: sx, ly: ly, oy: oy };
                    var s = e.indstr;
                    let r = graphic.canvasText(
                        paper,
                        sx + 2,
                        ly + oy/2,
                        s,
                        param.base_font_size / 3,
                        "lm", null, null, {font:param.repeat_mark_font}
                    );
                    this.hitManager.add(paper, bb.add_BB(r.bb), e);
                }); else if (e instanceof common.LongRest) {
                    let height = yprof.staff_frame ? param.rs_area_height : param.row_height;
                    let sx =
                        meas_start_x +
                        header_width; // header_width does not include header_body_margin
                    let fx = meas_end_x - footer_width;
                    var rh = height;
                    var r_lrmargin = 0.05;
                    var min_lrmargin = 5;
                    var max_lrmargin = 10;
                    var yshift = 0; // height / 6;
                    var vlmargin = 0.2;

                    let lrmargin = Math.max(
                        min_lrmargin,
                        Math.min(max_lrmargin, (sx + fx) * r_lrmargin)
                    );

                    var lx = sx + lrmargin;
                    var rx = fx - lrmargin;


                    let bb = new graphic.BoundingBox();
                    let r = graphic.canvasLine(
                        paper,
                        lx,
                        y_body_or_rs_base + height / 2 + yshift,
                        rx,
                        y_body_or_rs_base + height / 2 + yshift,
                        { width: height/5 }
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        paper,
                        lx,
                        y_body_or_rs_base + rh * vlmargin + yshift,
                        lx,
                        y_body_or_rs_base + rh - rh * vlmargin + yshift,
                        { width: "1" }
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        paper,
                        rx,
                        y_body_or_rs_base + rh * vlmargin + yshift,
                        rx,
                        y_body_or_rs_base + rh - rh * vlmargin + yshift,
                        { width: "1" }
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasText(
                        paper,
                        (sx + fx) / 2,
                        y_body_or_rs_base,
                        e.longrestlen,
                        param.base_font_size / 2,
                        "ct",
                        undefined,
                        false,
                        {font:param.repeat_mark_font}
                    );
                    bb.add_BB(r.bb);

                    this.hitManager.add(paper, bb, e);

                    //rest_or_long_rests_detected |= true;
                } else if (e instanceof common.Rest){
                    // This shall be whole rest
                    if(e.note_group_list[0].lengthIndicator.base != 1){
                        throw "Other than whole rest is here";
                    }
                    let sx =
                        meas_start_x +
                        header_width; // header_width does not include header_body_margin
                    let fx = meas_end_x - footer_width;
                    let cr = this.renderRest(
                        e,
                        paper,
                        true,
                        (sx + fx) / 2,
                        y_body_or_rs_base,
                        "c",
                        yprof.staff_frame ? param.rs_area_height : param.row_height,
                        yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                        param
                    );
                    this.hitManager.add(paper, cr.bb, e);
                    if (e.exceptinal_comment) {
                        // Above a whole rest that has the bar to itself: where it would sit above a chord.
                        let r = this.renderChordComment(paper, sx, yprof.mu.y + yprof.mu.height, e.exceptinal_comment.comment, param);
                        this.hitManager.add(paper, r.bb, e.exceptinal_comment);
                    }
                } else if (e instanceof common.Simile) {
                    // Simile mark in measure wide element if there is no other body elements in this measure
                    let sx =
                        meas_start_x +
                        header_width; // header_width does not include header_body_margin
                    let fx = meas_end_x - footer_width;
                    let r = this.renderSimileMark(
                        true,
                        paper,
                        (sx + fx) / 2,
                        y_body_or_rs_base,
                        yprof.staff_frame ? param.rs_area_height : param.row_height,
                        yprof.staff_frame ? param.rs_area_height : param.base_body_height,
                        e.numslash,
                        false,
                        "c"
                    );
                    this.hitManager.add(paper, r.bb, e);
                } else {
                    throw "Unkown measure wide instance detected";
                }
            }

            // An open ending's bracket over this bar: to here, closing at its repeat sign, a
            // double or final bar, or where the next ending starts; on to the next row if not.
            if (this.open_ending) {
                const ending = this.open_ending;
                if (ending.paper !== paper || ending.started_row !== yprof.body.y) {
                    if (ending.started_row !== undefined) {
                        // Carried over from the previous row: start again at this row's left.
                        ending.paper = paper;
                        ending.sx = meas_start_x;
                        ending.ly = yprof.body.y - 2 - ending.oy;
                    }
                    ending.started_row = yprof.body.y;
                }
                const end_mark = m.childNodes[m.childNodes.length - 1];
                const next = ml + 1 < row_elements_list.length ? row_elements_list[ml + 1] : next_measure;
                const next_starts_ending = next != null && next.childNodes.some(c => c instanceof common.LoopIndicator);
                const closes_repeat = end_mark instanceof common.LoopEndMark || end_mark instanceof common.LoopBothMark;
                const closes_section = end_mark instanceof common.MeasureBoundaryFinMark ||
                    (end_mark instanceof common.MeasureBoundaryMark && end_mark.nline == 2);
                // An ending also stops where its section does (a 2nd ending often just runs into
                // the next section, with no barline to stop at): it used to run on through the
                // rest of the chart.
                const next_in_other_block = next != null && next.parentNode !== m.parentNode;
                // A bracket stops at the end of its row, left open. The next row has no room
                // reserved above it, so a bracket carried on to it was drawn through the chords
                // of the row above (QA: "All In Love Is Fair", a 2nd ending ending a row early).
                const ends_row = ml + 1 >= row_elements_list.length;
                if (closes_repeat || closes_section || next_starts_ending || next_in_other_block || next == null) {
                    this.closeEnding(paper, meas_end_x - 4, closes_repeat);
                } else if (ends_row) {
                    this.closeEnding(paper, meas_end_x - 4, false);
                } else {
                    this.inked(paper, "repeat", () => graphic.canvasLine(paper, ending.sx, ending.ly, meas_end_x, ending.ly));
                    ending.sx = meas_end_x;
                }
            }

            m.renderprop.meas_end_x = meas_end_x;
            m.renderprop.meas_start_x = meas_start_x;

            this.hitManager.add(
                paper, 
                new graphic.BoundingBox(meas_start_x, y_base,meas_end_x - meas_start_x, yprof.end.y - y_base),
                m);

        } // measure loop

        // 0. Draw 5 lines
        if(yprof.staff_frame){
            let start_x   = row_elements_list[0].renderprop.meas_start_x;
            let end_x = row_elements_list[row_elements_list.length-1].renderprop.meas_end_x - 1; // -1 as meas_end_x point to the next point of end of boundary(= Normally total_width - x_margin)
            for (let i = 0; i < 5; ++i) {
                let intv = _5lines_intv;
                let dy = 0;
                graphic.canvasLine(paper, 
                    start_x, yprof.rs.y + i*intv+dy,
                    end_x,   yprof.rs.y + i*intv+dy,
                    {width:1});
            }      
        }

        // return {y_base:y_base + param.row_height + param.row_margin};
        return { rm_detected: yprof.rm.detected, mu_y: yprof.mu.y, y_base: yprof.end.y };
    }

    /**
     * Rows as the chart has them, except that a row with pitched notes which is wider than the
     * page is broken at barlines into the fewest rows that fit, its bars shared out evenly by
     * width. Chord names and rhythm slashes are squeezed to fit a narrow page and stay readable;
     * note heads, stems and accidentals squeezed the same way run into each other.
     */
    wrapNotatedRows(track, rows, param, page_content_width, music_context) {
        const pitched = (m) => m.childNodes.some((e) =>
            e instanceof common.Chord && e.note_group_list && e.note_group_list.some((ng) => ng.note_profiles));
        if (!param.wrap_notated_rows) return rows;
        if (!rows.some((row) => row.meas_row.length > 1 && row.meas_row.some(pitched))) return rows;

        if (!this.memCanvas) {
            this.memCanvas = graphic.createScratchCanvas();
            graphic.setupHiDPICanvas(this.memCanvas, param.paper_width / param.text_size, 400 / param.text_size, param.pixel_ratio, param.text_size);
        }
        graphic.setCanvasTextRenderConfig(this.memCanvas, this.text_render_config);
        const context = common.deepcopy(music_context);
        // What a row's own clef and signature take, near enough, when a row becomes two.
        const opening = this.drawSignature(this.memCanvas, 0, 0, param, music_context.signature_count, "treble", false).width;

        const out = [];
        rows.forEach((row, i) => {
            const list = row.meas_row;
            if (list.length < 2 || !list.some(pitched)) { out.push(row); return; }
            const before = i > 0 ? rows[i - 1].meas_row : null;
            const after = i < rows.length - 1 ? rows[i + 1].meas_row : null;
            const prev_measure = before ? before[before.length - 1] : null;
            const next_measure = after ? after[0] : null;
            // Measured as stage 1 measures it (which measures the rows again, as they end up).
            list.forEach((m) => {
                m.renderprop.body_grouping_info = this.determineBodyElementGrouping(this.classifyElements(m).body);
            });
            const yprof = this.screeningYAreas(list, 0, param, list[0].getVariable("SHOW_STAFF"),
                list[0].getVariable("REHARSAL_MARK_POSITION") == "Inner", prev_measure, false, false);
            if (!yprof.signature) { out.push(row); return; }
            const widths = this.screeningzXAreas(track, 0, this.memCanvas, list, prev_measure, next_measure, yprof, param, context)
                .map((info) => info.meas_fixed_width);
            const total = widths.reduce((sum, w) => sum + w, 0);
            if (total <= page_content_width) { out.push(row); return; }

            let n = 2;
            while (n < list.length && total + (n - 1) * opening > n * page_content_width) ++n;
            // Bars to each row in turn, until it has its share of the width.
            const share = total / n;
            const cuts = [0];
            let acc = 0;
            for (let k = 0; k < list.length; ++k) {
                const rows_left = n - cuts.length;
                const bars_left = list.length - k;
                if (k > cuts[cuts.length - 1] && rows_left > 0 && (acc + widths[k] / 2 > share * cuts.length || bars_left <= rows_left)) cuts.push(k);
                acc += widths[k];
            }
            cuts.push(list.length);
            for (let c = 0; c + 1 < cuts.length; ++c) {
                out.push({
                    meas_row: list.slice(cuts[c], cuts[c + 1]),
                    meas_row_rg_ids: row.meas_row_rg_ids.slice(cuts[c], cuts[c + 1]),
                    meas_row_block_ids: row.meas_row_block_ids.slice(cuts[c], cuts[c + 1])
                });
            }
        });
        return out;
    }

    /** The clef a row's notes are read in: %CLEF set before the row, else the chart's. */
    rowClef(track, row_elements_list) {
        const first = row_elements_list && row_elements_list[0];
        return readClef(first && first.getVariable ? first.getVariable("CLEF") : track.getVariable("CLEF"));
    }

    /**
     * The clef and the key's signature at the start of a row with pitched notes, from x (just
     * after the row's opening barline), on the staff whose top line is at y_top. Returns the
     * width taken, measured the same whether or not it is drawn.
     */
    drawSignature(paper, x, y_top, param, count, clef, draw) {
        const intv = param.rs_area_height / 4;
        const profile = (this.music_font_profile && this.music_font_profile.rhythm) || {};
        const num = (v, d) => (typeof v === "number" ? v : d);
        const bass = clef === "bass";
        const clefHeight = bass ? num(profile.fClefHeight, 3.6) : num(profile.gClefHeight, 7.0);
        const clefAbove = bass ? num(profile.fClefAboveF, 1.05) : num(profile.gClefAboveG, 4.4);
        const accYOffset = profile.noteAccidentalYOffset || { 11: -0.5, 1: 0, 0: 0 };
        const accHeight = profile.noteAccidentalHeightScale || 2.5;
        const glyphs = { 11: "uni266D", 1: "uni266F" };
        let cx = x + 3;
        // The G clef sits on the second line from the bottom, the F clef on the fourth.
        const y_line = y_top + intv * (bass ? 1 : 3);
        const drawn = graphic.canvasImage(paper, this.getMusicGlyph(bass ? "uniE062" : "uniE050"), cx, y_line - clefAbove * intv, null, clefHeight * intv, "lt", draw);
        cx += drawn.bb.get().w + 3;
        signatureMarks(count, clef).forEach((mark) => {
            const y = y_top + (intv / 2) * (8 - mark.step);
            const r = graphic.canvasImage(paper, this.getMusicGlyph(glyphs[mark.acc]), cx, y + intv * (accYOffset[mark.acc] || 0), null, intv * accHeight, "lm", draw);
            cx += r.bb.get().w + 0.5;
        });
        return { width: cx + 3 - x };
    }

    drawSegno(paper, param, x, y, segno, B) {
        return this.inked(paper, "sign", () => this.drawSegnoPlain(paper, param, x, y, segno, B));
    }

    drawSegnoPlain(paper, param, x, y, segno, B) {
        var lx = x;
        var img_width = B/3;
        var img_height = B/2;
        var text_size = B/2;
        let bb = new graphic.BoundingBox();
        let r = graphic.canvasImage(paper, 
            this.getMusicGlyph("uniE047"), //segno.svg
            lx, 
            y, 
            img_width, 
            img_height,
            "lb",
            true);
        lx += img_width;
        bb.add_BB(r.bb);
        if (segno.number !== null) {
            let r = graphic.canvasText(
                paper,
                lx,
                y,
                segno.number,
                text_size,
                "lb"
                , null, null, {font:param.repeat_mark_font}
            );
            lx += r.width;
            bb.add_BB(r.bb);
        }
        if (segno.opt !== null) {
            let r = graphic.canvasText(
                paper,
                lx,
                y,
                "(" + segno.opt + ")",
                text_size,
                "lb"
                , null, null, {font:param.repeat_mark_font}
            );
            lx += r.width;
            bb.add_BB(r.bb);
        }

        return { width: lx - x, bb:bb };
    }

    drawCoda(paper, param, x, y, align, coda, B) {
        return this.inked(paper, "sign", () => this.drawCodaPlain(paper, param, x, y, align, coda, B));
    }

    drawCodaPlain(paper, param, x, y, align, coda, B) {
        let bb = new graphic.BoundingBox();
        var width = 0;
        var ys = 0;
        var img_width = B/2;
        var img_height = B/2;
        var text_size = B/2;
        if (align[1] == "b") {
            ys = - img_height;
        } else if (align[1] == "m") {
            ys = - img_height/2;
        }
        // var img_y = y; // + ys;

        if (align[0] == "r") {
            if (coda.number !== null) {
                let r = graphic.canvasText(
                    paper,
                    x,
                    y, //img_y + img_height,
                    coda.number,
                    text_size,
                    "rb", null, null, {font:param.repeat_mark_font}
                );
                width += r.width;
                bb.add_BB(r.bb);
            }
            let r = graphic.canvasImage(paper, 
                this.getMusicGlyph("uniE048"),  //coda.svg
                x - width, 
                y, 
                img_width, 
                img_height,
                "rb",
                true);
            width += img_width;
            bb.add_BB(r.bb);
        } else if (align[0] == "l") {
            let r = graphic.canvasImage(paper, 
                this.getMusicGlyph("uniE048"),  // coda.svg
                x , 
                y, 
                img_width, 
                img_height,
                "lb",
                true);
            width += img_width;
            bb.add_BB(r.bb);
            if (coda.number !== null) {
                let r = graphic.canvasText(
                    paper,
                    x + width,
                    y, //img_y + img_height,
                    coda.number,
                    text_size,
                    "lb",
                    null, null, {font:param.repeat_mark_font}
                );
                width += r.width;
                bb.add_BB(r.bb);
            }
        } else {
            throw "NOT SUPPORTED";
        }
        return { bb: bb };
    }

    /**
     * Text above a chord ('…'@ C). A fermata (the 𝄐 character, or the word Fermata, as iReal Pro
     * imports write it) is drawn as the symbol: an arc over a dot.
     */
    renderChordComment(paper, x, y_bottom, comment, param) {
        return this.inked(paper, "comment", () => this.renderChordCommentPlain(paper, x, y_bottom, comment, param));
    }

    renderChordCommentPlain(paper, x, y_bottom, comment, param) {
        const text = String(comment ?? "").trim();
        if (text === "\u{1D110}" || /^fermata$/i.test(text)) {
            const w = param.base_font_size * 0.62;
            const cx = x + w / 2;
            const cy = y_bottom - 1;
            const ctx = paper.getContext("2d");
            ctx.save();
            ctx.lineWidth = Math.max(1.2, w / 9);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(cx, cy, w / 2, Math.PI, 2 * Math.PI, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy - w * 0.12, Math.max(1.2, w / 9), 0, 2 * Math.PI, false);
            ctx.fill();
            ctx.restore();
            return { bb: new graphic.BoundingBox(x, cy - w / 2 - 1, w, w / 2 + 2) };
        }
        return graphic.canvasText(paper, x, y_bottom, comment, param.base_font_size / 2, "lb");
    }

    renderChordAsString(chord, paper, x, y_body_base, param, draw) {
        const chordProfile = (this.music_font_profile && this.music_font_profile.chord) || getMusicFontProfile("bravura").chord;
        const userChordScale = (typeof param.chord_font_scale === "number" && param.chord_font_scale > 0) ? param.chord_font_scale : 1.0;
        const B = param.base_font_size * userChordScale * chordProfile.fontSizeScale;
        let r = graphic.canvasText(
            paper,
            x,
            y_body_base + param.row_height / 2,
            chord.chord_str,
            B * 0.6,
            "lm",
            undefined,
            !draw
        );

        return { bb: r.bb };
    }

    renderRest(
        e,
        paper,
        draw,
        x,
        y_body_or_rs_base,
        align, // "l or "c" or "r"
        row_height,
        base_body_height,
        param
    ) {
        let _5i = base_body_height / 4; 
        var yoffsets = {
            // On a staff a whole rest hangs from the line above the middle one. Without a staff it
            // hangs at the height a half rest sits at. Both glyphs are the ones with their own
            // short ledger line, which is what tells them apart there.
            1: param.rhythm_without_staff ? 0.5 : -_5i - 0.5, // 0.5 is subpixel adjustment
            2: (-_5i / 6) * 4 + 0.5,
            4: -_5i * 1.5,
            8: -_5i + 0.5,
            16: 0   + 0.5,
            32: 0   + 0.5,
            64: _5i + 0.5
        };
        var heights = {
            1: (_5i / 6) * 4,
            2: (_5i / 6) * 4,
            4: _5i * 3,
            8: _5i * 2.5,
            16: _5i * 2.5,
            32: _5i * 2.5,
            64: _5i * 2.5
        };
        var dot_xoffsets = {
            1: 16,
            2: 16,
            4: 10,
            8: 12,
            16: 14,
            32: 16,
            64: 18
        };
        var rd = e.note_group_list[0].lengthIndicator.base;
        var numdot = e.note_group_list[0].lengthIndicator.numdot;
        var oy = yoffsets[rd];
        var fs = 14;
        var ctx = paper.getContext("2d");
        // eslint-disable-next-line no-constant-condition
        if (false) {
            for (var i = 0; i < 5; ++i) {
                graphic.canvasLine(
                    paper,
                    x,
                    y_body_or_rs_base + i * _5i,
                    x + 20,
                    y_body_or_rs_base + i * _5i,
                    { width: 1 }
                );
            }
        }
        let namemap = {1:"uniE4F4", 2:"uniE4F5", 4:"uniE4E5", 8:"uniE4E6"};
        let img = this.getMusicGlyph(namemap[(rd <= 4 ? rd : 8)]);
        let s = img.height / heights[rd];

        const restProfile = (this.music_font_profile && this.music_font_profile.rest) || { stackXShift: 2, stackYShiftIn5Lines: -1 };
        let rdx = restProfile.stackXShift;
        let rdy = restProfile.stackYShiftIn5Lines * _5i;
        
        let nKasane = common.myLog2(rd) - 2;

        // pre-calculate total width
        let w = 0;
        if (rd <= 4) {
            w = img.width / s;
        } else {
            w = rdx * (nKasane-1) + img.width / s;
        }
        // dots
        w = Math.max(w, dot_xoffsets[rd] + (numdot-1)*5);

        if(align == "c") x -= w/2;
        else if(align == "r") x -= w;

        if(draw){            
            if (rd <= 4) {
                ctx.drawImage(
                    img,
                    x,
                    y_body_or_rs_base + row_height / 2 + oy,
                    img.width / s,
                    img.height / s
                );
            } else {
                for (var k = 0; k < nKasane; ++k) {
                    ctx.drawImage(
                        img,
                        x + k * rdx,
                        y_body_or_rs_base + row_height / 2 + k * rdy + oy,
                        img.width / s,
                        img.height / s
                    );
                }
            }
            // dots
            for (var di = 0; di < numdot; ++di) {
                graphic.canvasCircle(
                    paper,
                    x + dot_xoffsets[rd] + di * 5,
                    y_body_or_rs_base + row_height / 2 - _5i / 2,
                    1
                );
            }
        }

        return { bb: new graphic.BoundingBox(x,y_body_or_rs_base, w, row_height)};
    }

    renderSimileMark(
        draw,
        paper,
        x,
        y_body_base,
        row_height,
        base_body_height, // In RS area, row_height == base_body_height is asuumed
        numslash,
        put_boundary,
        align
    ) {
        var h = 4;
        var H = 12;
        var i = 4;
        var cm = 2;
        var cr = 1.2;
        var _5lines_intv = base_body_height / 4;
        var width = (h + i) * (numslash - 1) + h + H;

        if (align == "c") x -= width / 2;
        else if (align == "r") x -= width;

        var x0 = x;
        let bb = new graphic.BoundingBox();
        if (draw){
            let r = graphic.canvasCircle(
                paper,
                x + cm,
                y_body_base + row_height/2 - _5lines_intv * 0.5,
                cr
            );
            bb.add_BB(r.bb);
        }
        for (let r = 0; r < numslash; ++r) {
            var y = y_body_base + row_height/2;
            x += (h + i) * r;
            if (draw) {
                var points = [
                   [x, y + _5lines_intv * 1],
                   [x + h, y + _5lines_intv * 1],
                    [x + h + H, y - _5lines_intv * 1],
                    [x + H, y - _5lines_intv * 1]
                ];
                let r = graphic.canvasPolygon(paper, points, true, true);   
                bb.add_BB(r.bb);  
            }
        }
        if (draw){
            let r = graphic.canvasCircle(
                paper,
                x + h + H - cm,
                y_body_base + row_height/2 + _5lines_intv * 0.5,
                cr
            );
            bb.add_BB(r.bb);
        }
        if (put_boundary) {
            if (draw){
                let r = graphic.canvasLine(
                    paper,
                    x0 + width / 2,
                    y_body_base,
                    x0 + width / 2,
                    y_body_base + row_height,
                    { width: 1 }
                );
                bb.add_BB(r.bb);
            }
        }
        return {width: width, bb:bb};
    }

    renderChord(draw, chord, transpose, half_type, key, canvas, x, y_body_base, param, C7_width) {
        return this.inked(canvas, "chord", () =>
            this.renderChordPlain(draw, chord, transpose, half_type, key, canvas, x, y_body_base, param, C7_width));
    }

    renderChordPlain(
        draw,
        chord,
        transpose,
        half_type,
        key,
        canvas,
        x,
        y_body_base,
        param,
        C7_width
    ) {
        if (chord.is_no_chord) {
            // N.C.: the letters in the chord font, a little smaller than a root, not transposed.
            const chordProfile = (this.music_font_profile && this.music_font_profile.chord) || getMusicFontProfile("bravura").chord;
            const userChordScale = (typeof param.chord_font_scale === "number" && param.chord_font_scale > 0) ? param.chord_font_scale : 1.0;
            const B = param.base_font_size * userChordScale * chordProfile.fontSizeScale;
            let r = graphic.canvasText(canvas, x, y_body_base + param.row_height / 2, "N.C.", B * 0.75, "lm", undefined, !draw);
            return { width: r.bb.width(), bb: r.bb };
        }
        if (!chord.is_valid_chord) {
            let r = this.renderChordAsString(
                chord,
                canvas,
                x,
                y_body_base,
                param,
                draw
            );
            // add width for now. TODO : remove
            return {width: r.bb.width(), bb:r.bb};
        }

        var bb = new graphic.BoundingBox();

        var ce = this.chordElemClassify(chord, transpose, half_type, key);
        var bases = ce.bases;
        var elems = ce.mid_elem_objs;

        var y = y_body_base;
        const chordProfile = (this.music_font_profile && this.music_font_profile.chord) || getMusicFontProfile("bravura").chord;
        const userChordScale = (typeof param.chord_font_scale === "number" && param.chord_font_scale > 0) ? param.chord_font_scale : 1.0;
        var B = param.base_font_size * userChordScale * chordProfile.fontSizeScale;
        const useTextAccidentals = chordProfile.useTextAccidentals;

        // if bases are null, elems are null, then it is just a duration information
        if (bases[0] == null && bases[1] == null && elems === undefined) {
            return { width: B, bb: new graphic.BoundingBox(x, y_body_base, B, B) }; // TODO : Check
        }

        var _3rdelem = ce._3rdelem;
        var _5thelem = ce._5thelem;
        var _6791113suselem = ce._6791113suselem;
        var _alteredelem = ce._alteredelem; // #11, #9, b9, #13, b13,

        var upper_width = 0;
        var lower_width = 0;
        var tensions_width = 0;
        var onbass_width = 0;

        var rootCharHeight = graphic.getCharProfile(B, null, canvas.ratio, canvas.zoom).height;


        // Position parameters
        var upper_tension_y_offset = 0; // Baseline is middle of main chord character
        var lower_onbass_y_offset = rootCharHeight/16; // Slight offset so that on bass does not interfer with tensions. Baseline is bottom of main chord character. For on bass this applies for normal onbass style. For on bass style of "below", offset 0 is applied.

        var root = bases[0];
        var onbass = bases[1];


        let chord_offset_on_bass = 0;
        if(onbass != null && param.on_bass_style == "below")
            chord_offset_on_bass = param.on_bass_below_y_offset;

        // Character width scaling, ratio to base font size in pt. Note that 1.0 does not mean the width of base character.
        // In most case, non-proportional font have differnt width for each cahracter. 
        // Typically "G" has max width among characters used for chords.
        // Adjustment based on "G" sometimes lead to too much space for other thinner fonts like "F".
        // A little bit of compressing the default character width will absorb such a difference. Here *0.9 is used. 
        var char_width_scale = chordProfile.charWidthScale;
        var main_char_width = chordProfile.mainCharWidth;
        var space_char_width = chordProfile.spaceCharWidth;

        if (root) {
            let r = graphic.canvasText(
                canvas,
                x,
                y + param.row_height/2 + chord_offset_on_bass,
                root[0],
                B,
                "lm",
                B * char_width_scale,
                !draw
            );
            bb.add_BB(r.bb);
            upper_width = B * main_char_width;
            lower_width = B * main_char_width;
            if (root.length == 2) {
                let acc_height = rootCharHeight/2.0+rootCharHeight/8.0;
                let acc_width = B * chordProfile.rootAccWidth;
                const accidentalChar = root[1] == "b" ? "\u266D" : "\u266F";
                if (useTextAccidentals) {
                    let r = graphic.canvasText(
                        canvas,
                        x + upper_width,
                        y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                        accidentalChar,
                        B * chordProfile.accidentalTextScaleRoot,
                        "lb",
                        B * chordProfile.accidentalTextScaleRoot,
                        !draw
                    );
                    bb.add_BB(r.bb);
                    upper_width += r.width;
                } else {
                    if (draw){
                        let r = graphic.canvasImage(
                            canvas,
                            this.getMusicGlyph(root[1] == "b" ? "uni266D" : "uni266F"),
                            x + upper_width,
                            y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                            acc_width,
                            acc_height,
                            "lb");
                        bb.add_BB(r.bb);
                    }
                    upper_width += acc_width;
                }
            }
        } else {
            // No root but only bass
            // Add space to eliminate the conbination with previous chord
            if(param.on_bass_style != "below"){
                upper_width = B * space_char_width;
                lower_width = B * space_char_width;
            }
        }

        // Half diminish is firstly rendered
        if(ce._halfdim_exists){
            // Remove m7 and -5
            _3rdelem = _3rdelem.filter((e)=>!(e.type=="triad" && e.value=="m"));
            _6791113suselem = _6791113suselem.filter((e)=>!(e.type=="dig"&&e.value=="7"));
            _5thelem = _5thelem.filter((e)=>!(e.type=="tension"&&e.value=="b"));

            let r = graphic.canvasText(
                canvas,
                x + lower_width,
                y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                String.fromCharCode(0x00d8),
                B * 0.5,
                "lb",
                B * 0.5,
                !draw
            );
            lower_width += r.width;
            bb.add_BB(r.bb);
        }

        _3rdelem.forEach(e => {
            if (e.type == "M"/* && _6791113suselem.length > 0*/) {
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    String.fromCharCode(0x0394),
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "triad" && e.value == "m") {
                const minorChar = param.minor_chord_style === "m" ? "m" : String.fromCharCode(0x2013);
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    minorChar,
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "triad" && e.value == "dim") {
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    String.fromCharCode(0x004f),
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            } else {
                // Unkown type
            }
        });
        _6791113suselem.forEach(e => {
            if (e.type == "dig") {
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    e.value,
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "sus") {
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    e.type + (e.param ? e.param : ""),
                    B * 0.5,
                    "lb",
                    B * 0.8,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "tension" && e.value == "add") {
                let r = graphic.canvasText(
                    canvas,
                    x + lower_width,
                    y + param.row_height/2 + rootCharHeight/2 + chord_offset_on_bass + lower_onbass_y_offset,
                    e.value + (e.param ? e.param : ""),
                    B * 0.5,
                    "lb",
                    B * 0.8,
                    !draw
                );
                lower_width += r.width;
                bb.add_BB(r.bb);
            }
        });
        _5thelem.forEach(e => {
            if (e.type == "tension" && e.value == "b") {
                let r = graphic.canvasText(
                    canvas,
                    x + upper_width,
                    y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                    "-5",
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                upper_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "tension" && e.value == "#") {
                let r = graphic.canvasText(
                    canvas,
                    x + upper_width,
                    y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                    "+5",
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                upper_width += r.width;
                bb.add_BB(r.bb);
            } else if (e.type == "triad" && e.value == "+") {
                let r = graphic.canvasText(
                    canvas,
                    x + upper_width,
                    y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                    "+",
                    B * 0.5,
                    "lb",
                    B * 0.5,
                    !draw
                );
                upper_width += r.width;
                bb.add_BB(r.bb);
            }
        });

        if (_alteredelem.length > 0) {
            var tensions_pos = Math.max(upper_width, lower_width); // Assume onbass below does not exceed lower_width
            let r = graphic.canvasText(
                canvas,
                x + tensions_pos,
                y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                "(",
                B * 0.5,
                "lb",
                B * 0.5,
                !draw
            );
            tensions_width += r.width;
            bb.add_BB(r.bb);
            var h = graphic.getCharProfile(B * 0.5, null, canvas.ratio, canvas.zoom).height;
            _alteredelem.forEach((e, index) => {
                if(e.type == "tension" && (e.value == "b" || e.value == "#")){
                    if (useTextAccidentals) {
                        let r = graphic.canvasText(
                            canvas,
                            x + tensions_pos + tensions_width,
                            y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                            e.value=="b" ? "\u266D" : "\u266F",
                            B * chordProfile.accidentalTextScaleTension,
                            "lb",
                            B * chordProfile.accidentalTextScaleTension,
                            !draw
                        );
                        bb.add_BB(r.bb);
                        tensions_width += r.width;
                    } else {
                        if (draw){
                            let r = graphic.canvasImage(canvas,
                                this.getMusicGlyph(e.value=="b" ? "uni266D" : "uni266F"),
                                x + tensions_pos + tensions_width,
                                y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                                B * chordProfile.tensionAccWidth,
                                h,
                                "lb"
                            );
                            bb.add_BB(r.bb);
                        }
                        tensions_width += B * chordProfile.tensionAccWidth;
                    }

                    let r = graphic.canvasText(
                        canvas,
                        x + tensions_pos + tensions_width,
                        y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                        e.param,
                        B * 0.5,
                        "lb",
                        B * 0.5,
                        !draw
                    );
                    tensions_width += r.width;
                    bb.add_BB(r.bb);
                } else if (e.type == "tension" && e.value == "alt"){
                    let r = graphic.canvasText(
                        canvas,
                        x + tensions_pos + tensions_width,
                        y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                        "alt",
                        B * 0.5,
                        "lb",
                        B * 0.75,
                        !draw
                    );
                    tensions_width += r.width;
                    bb.add_BB(r.bb);
                } else if (e.type == "tension" && e.value == "omit"){
                    let r = graphic.canvasText(
                        canvas,
                        x + tensions_pos + tensions_width,
                        y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                        e.value + e.param, // take same appropach as sus/add.
                        B * 0.5,
                        "lb",
                        B * 0.9, // "omit" is 4 chars then expand a little bit
                        !draw
                    );
                    tensions_width += r.width;
                    bb.add_BB(r.bb);
                }

                if (index != _alteredelem.length - 1) {
                    let r = graphic.canvasText(
                        canvas,
                        x + tensions_pos + tensions_width,
                        y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                        ", ",
                        B * 0.5,
                        "lb",
                        B * 0.5,
                        !draw
                    );
                    tensions_width += r.width;
                    bb.add_BB(r.bb);
                }
            });
            r = graphic.canvasText(
                canvas,
                x + tensions_pos + tensions_width,
                y + param.row_height/2 + chord_offset_on_bass + upper_tension_y_offset,
                ")",
                B * 0.5,
                "lb",
                B * 0.5,
                !draw
            );
            tensions_width += r.width;
            bb.add_BB(r.bb);
        }

        if (onbass != null) {

            let on_bass_below_a_margin = param.on_bass_style == "below" ? 1 : 0;

            var onbass_pos =
                param.on_bass_style == "below" ?
                x :
                x + lower_width;

            let on_bass_y_offset = 
                param.on_bass_style == "below" ?
                0 :
                lower_onbass_y_offset;

            let r = graphic.canvasText(
                canvas,
                onbass_pos,
                y + param.row_height/2 + rootCharHeight/2
                 + chord_offset_on_bass
                 + on_bass_below_a_margin
                 + on_bass_y_offset,
                "/" + onbass[0],
                B * 0.45,
                param.on_bass_style == "below"  ? "lt" : "lb",
                B * 0.5,
                !draw
            );
            onbass_width += r.width;
            bb.add_BB(r.bb);
            if (onbass.length == 2) {
                const accidentalChar = onbass[1] == "b" ? "\u266D" : "\u266F";
                const accidentalAlign = param.on_bass_style == "below"  ? "lt" : "lb";
                const accidentalY = y + param.row_height/2 + rootCharHeight/2
                    + chord_offset_on_bass
                    + on_bass_below_a_margin
                    + on_bass_y_offset;
                if (useTextAccidentals) {
                    let rd = graphic.canvasText(
                        canvas,
                        onbass_pos + onbass_width,
                        accidentalY,
                        accidentalChar,
                        B * chordProfile.accidentalTextScaleOnBass,
                        accidentalAlign,
                        B * chordProfile.accidentalTextScaleOnBass,
                        !draw
                    );
                    bb.add_BB(rd.bb);
                    onbass_width += rd.width;
                } else {
                    if (draw){
                        let rd = graphic.canvasImage(canvas, 
                            this.getMusicGlyph(onbass[1] == "b" ? "uni266D" : "uni266F"),
                            onbass_pos + onbass_width, 
                            accidentalY,
                            B * chordProfile.onBassAccWidth,
                            r.height, 
                            accidentalAlign,
                            true);
                        bb.add_BB(rd.bb);
                    }
                    onbass_width += B * chordProfile.onBassAccWidth;
                }
            }

            //if(param.on_bass_style != "below")
            //    lower_width += onbass_width;
        }


        var width = 0;
        if(param.on_bass_style == "below" )
            // max of overall-tension, overall-lower, overall onbass(below)
            width = Math.max( Math.max(upper_width, lower_width) + tensions_width, lower_width, onbass_width);
        else{
            // max of overall-tension and overall lower
            width = Math.max( Math.max(upper_width, lower_width) + tensions_width, lower_width + onbass_width );
        }

        return { width: width, bb:bb }; // width and bb.width() could be differnt. TODO : Clean up.
    }

    /**
     * Draw boundary
     * @private
     * @param side : 'begin' or 'end' of boundary for current measure
     * @param e0 : Boundary element: 0
     *             - 'end' boundary if the previous measure when <side> is 'begin'
     *             - 'end' boundary of current measure when <side> is 'end' 
     *             - can be null if there is no previous measure when <side> is 'begin'.
     * @param e1 : Boundary element: 1
     *             - 'begin' boundary of current measure when <side> is 'begin'
     *             - 'begin' boundary of next measure when <side> is 'end'
     *             - can be null if there is no next measure when <side> is 'end'.
     * @param is_row_edge : Whether this boundary is at the edge of row( left edge if <side> is 'begin', or right edge if <side> is 'end')
     * @param paper : Paper object
     * @param x : Current x position
     * @param darw : Whether to draw or just estimating sizes
     *
     * @return dictionary with following keys and values
     *             x : updated x position.
     */
    /**
     * Draws one end-of-measure mark right-aligned at `x`; returns its bounding box.
     */
    drawFooterMark(paper, param, x, y, e) {
        return this.inked(paper, "sign", () => this.drawFooterMarkPlain(paper, param, x, y, e));
    }

    drawFooterMarkPlain(paper, param, x, y, e) {
        if (e instanceof common.Coda) {
            return this.drawCoda(paper, param, x, y, "rb", e, param.base_font_size).bb;
        }
        if (e instanceof common.ToCoda) {
            let r = this.drawCoda(paper, param, x, y, "rb", e, param.base_font_size);
            let rt = graphic.canvasText(
                paper, x - r.bb.width() - 2, y, "To",
                param.base_font_size / 2,
                "rb", null, null, {font:param.repeat_mark_font}
            );
            return r.bb.add_BB(rt.bb);
        }
        // DaCapo, DalSegno, Fine: text
        return graphic.canvasText(
            paper, x, y, e.toString(),
            param.base_font_size / 2,
            "rb", null, null, {font:param.repeat_mark_font}
        ).bb;
    }

    /**
     * Gap between begin-repeat dots and a time signature right after them. Music fonts draw
     * digits with a left overhang (Petaluma's especially), so the plain left margin let the
     * "4" cover the dots.
     */
    timeSigGapAfterBoundary(drawType) {
        return (drawType === "b" || drawType === "B") ? 4 : 0;
    }

    drawBoundary(side, e0, e1, is_row_edge, canvas, x, y_body_base, row_height, base_body_height, param, draw, below_barline = 0) {
        // A repeat sign, and the "(3 times)" under it, are the repeat colour; other barlines are plain.
        const type = (is_row_edge === null || is_row_edge == false)
            ? this.boundaryTypeWithoutLineBreak(e0, e1)
            : this.boundaryTypeWithLineBreak(e0, e1, side);
        const repeats = type === "b" || type === "e" || type === "B";
        return this.inked(canvas, repeats ? "repeat" : "barline", () =>
            this.drawBoundaryPlain(side, e0, e1, is_row_edge, canvas, x, y_body_base, row_height, base_body_height, param, draw, below_barline));
    }

    drawBoundaryPlain(
        side,
        e0,
        e1,
        is_row_edge,
        canvas,
        x,
        y_body_base,
        row_height,
        base_body_height,
        param,
        draw,
        below_barline = 0 // Height of what is drawn under the barline, which "(3 times)" goes under
    ) {

        var draw_type = null; // "s, d, lb, le, lb, f"

        var w = 0; // width of boundary
        let actual_boundary = 0; // Actual boundary when having more than 1 pixel width.
        
        let bb = new graphic.BoundingBox();
        let bb2 = new graphic.BoundingBox(); // in case separated bb required.

        if (side == "end" && !is_row_edge) {
            // If this is not the last measure in this line, then does not draw the boundary. Draw in the "begin" side of next measure.
            return { drawn:false, width: 0, actual_boundary : 0, bb:null, bb2:null };
        }

        if (is_row_edge === null || is_row_edge == false) {
            // 1. 2 boundaries in  differnt rows in the code will be rendered as an adjacent measure, or
            // 2. The adjacent measures in the codes are measured as is
            draw_type = this.boundaryTypeWithoutLineBreak(e0, e1);
        } else {
            // 1. The adjacnet measures in the codes are measured in differnt rows
            // 2. 2 boundraies in differnt rows in the code will be rendered as is (i.e. for differnt rows)
            draw_type = this.boundaryTypeWithLineBreak(e0, e1, side);
        }

        //console.log([draw_type, side]);
        let xshift = null;

        let r = null;

        switch (draw_type) {
            case "s":
            case "d":
                // begin and end
                var nline = draw_type == "s" ? 1 : 2;
                var barintv = 3;
                w = 1 + (nline - 1) * barintv;
                for (var li = 0; li < nline; ++li) {
                    if (draw){
                        let r = graphic.canvasLine(
                            canvas,
                            x + li * barintv,
                            y_body_base,
                            x + li * barintv,
                            y_body_base + row_height
                        );
                        bb.add_BB(r.bb);
                    }
                }
                actual_boundary = x + (nline-1) * barintv;
                break;
            case "b":
                // begin only
                w = 8;
                actual_boundary = x;
                if (draw){
                    let r = graphic.canvasLine(
                        canvas,
                        x,
                        y_body_base,
                        x,
                        y_body_base + row_height,
                        { width: 2 }
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + 3,
                        y_body_base,
                        x + 3,
                        y_body_base + row_height
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasCircle(
                        canvas,
                        x + 7,
                        y_body_base + (row_height / 4) * 1.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasCircle(
                        canvas,
                        x + 7,
                        y_body_base + (row_height / 4) * 2.5,
                        1
                    );
                    bb.add_BB(r.bb);
                }
                break;
            case "e":
                // begin and end
                w = 8;
                actual_boundary = x + w;
                xshift = side == "end" ? 0 : 0;
                if (draw){
                    let r = graphic.canvasCircle(
                        canvas,
                        x + xshift,
                        y_body_base + (row_height / 4) * 1.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasCircle(
                        canvas,
                        x + xshift,
                        y_body_base + (row_height / 4) * 2.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + xshift + 4,
                        y_body_base,
                        x + xshift + 4,
                        y_body_base + row_height
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + xshift + 7,
                        y_body_base,
                        x + xshift + 7,
                        y_body_base + row_height,
                        { width: 2 }
                    );
                    bb.add_BB(r.bb);
                }
                if (e0.times !== null && (e0.ntimes || e0.times != 2)) {
                    let stimes = e0.ntimes == true ? "X" : "" + e0.times;
                    if (draw){
                        let r = graphic.canvasText(
                            canvas,
                            x + xshift + w,
                            y_body_base + row_height + below_barline + param.xtimes_mark_y_margin,
                            "(" + stimes + " times)",
                            param.base_font_size / 2,
                            "rt", null, null, {font:param.repeat_mark_font}
                        );
                        bb2.add_BB(r.bb);
                    }
                }
                break;
            case "B":
                // begin only
                w = 15;
                actual_boundary = x + w/2;
                if (draw){
                    let r = graphic.canvasCircle(
                        canvas,
                        x,
                        y_body_base + (row_height / 4) * 1.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasCircle(
                        canvas,
                        x,
                        y_body_base + (row_height / 4) * 2.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + 4,
                        y_body_base,
                        x + 4,
                        y_body_base + row_height
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + 7,
                        y_body_base,
                        x + 7,
                        y_body_base + row_height,
                        { width: 2 }
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + 10,
                        y_body_base,
                        x + 10,
                        y_body_base + row_height
                    );
                    bb.add_BB(r.bb);
                }

                if (e0.times !== null && (e0.ntimes || e0.times != 2)) {
                    let stimes = e0.ntimes == true ? "X" : "" + e0.times;
                    if (draw){
                        let r = graphic.canvasText(
                            canvas,
                            x + 8,
                            y_body_base + row_height + below_barline + param.xtimes_mark_y_margin,
                            "(" + stimes + " times)",
                            param.base_font_size / 2,
                            "rt", null, null, {font:param.repeat_mark_font}
                        );
                        bb2.add_BB(r.bb);
                    }
                }
                if (draw){
                    let r = graphic.canvasCircle(
                        canvas,
                        x + 14,
                        y_body_base + (row_height / 4) * 1.5,
                        1
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasCircle(
                        canvas,
                        x + 14,
                        y_body_base + (row_height / 4) * 2.5,
                        1
                    );
                    bb.add_BB(r.bb);
                }
                break;
            case "f":
                // begin and end (normally, end)
                w = 5;
                xshift = side == "end" ? 0 : 0;
                actual_boundary = x + w;
                if (draw){
                    let r = graphic.canvasLine(
                        canvas,
                        x + xshift,
                        y_body_base,
                        x + xshift,
                        y_body_base + row_height
                    );
                    bb.add_BB(r.bb);
                    r = graphic.canvasLine(
                        canvas,
                        x + xshift + 3,
                        y_body_base,
                        x + xshift + 3,
                        y_body_base + row_height,
                        { width: 2 }
                    );
                    bb.add_BB(r.bb);
                }
                break;
            case "r":
                r = this.renderSimileMark(
                    draw,
                    canvas,
                    x,
                    y_body_base,
                    row_height,
                    base_body_height,
                    2,
                    true,
                    "l"
                );
                x += r.width;
                w = r.width;
                actual_boundary = x + w/2;
                if(draw) bb.add_BB(r.bb);
                break;
            default:
                throw "Internal error";
        }
        return { drawn: true, width: w, actual_boundary: actual_boundary, bb:bb, bb2:bb2.width()>0?bb2:null, draw_type: draw_type };
    }


}
