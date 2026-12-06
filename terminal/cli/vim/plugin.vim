" @NAME@ — load the colorscheme unless you already chose one in your vimrc.
if !exists('g:colors_name') || g:colors_name ==# 'default'
	silent! colorscheme @NAME_LC@
endif
