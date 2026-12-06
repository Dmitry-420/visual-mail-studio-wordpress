<?php
/**
 * Plugin Name: Visual Mail Studio Demo
 * Description: Public browser-only demo of Visual Mail Studio. Use [visual_mail_studio_demo].
 * Version: 1.1.2
 * Requires at least: 6.2
 * Requires PHP: 7.4
 * Author: Dmitriy Ryndin
 * License: GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Render an isolated frame with only static demo assets. */
function vms_public_demo_shortcode( $atts = array() ) {
	$atts = shortcode_atts( array( 'height' => 900 ), $atts, 'visual_mail_studio_demo' );
	$height = min( 2000, max( 480, absint( $atts['height'] ) ) );
	$url = add_query_arg( 'v', '1.0.1', plugins_url( 'assets/demo.html', __FILE__ ) );
	return sprintf(
		'<iframe class="vms-public-demo" src="%1$s" title="%2$s" width="100%%" height="%3$d" style="display:block;width:100%%;max-width:100%%;border:0;border-radius:12px;background:#f4f8f7;" sandbox="allow-scripts allow-modals" referrerpolicy="no-referrer"></iframe>',
		esc_url( $url ),
		esc_attr__( 'Visual Mail Studio — interactive demo', 'visual-mail-studio-demo' ),
		$height
	);
}
add_shortcode( 'visual_mail_studio_demo', 'vms_public_demo_shortcode' );
