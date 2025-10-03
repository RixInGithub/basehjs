alpha = "hHiIjJkK!"
chklist = []
h2b = {0:"0000",1:"0001",2:"0010",3:"0011",4:"0100",5:"0101",6:"0110",7:"0111",8:"1000",9:"1001",a:"1010",b:"1011",c:"1100",d:"1101",e:"1110",f:"1111"}

function baseh(origInp) {
	var aBuf = [...Buffer.from(alpha.slice(0,-1))]
	inp = Buffer.from(origInp, "utf8")
	while (inp[inp.length-1]==alpha[alpha.length-1].charCodeAt(0)) inp = inp.slice(0,-1)
	var isBaseH = [...inp].every(function(a){return(aBuf).includes(a)}) // this boolean over here checks if input only contains base-h alphabet and optionally ends with however much of alpha[-1]
	inp = Buffer.from(origInp, "utf8") // "mustve been the wind"
	if (isBaseH) {
		var out
		inp = inp.toString("utf8") // "nvm lmfao no need for buffering"
		var lastByteLen = inp.match(new RegExp(`${alpha[alpha.length-1]}*$`))[0].length
		if (!(lastByteLen <3)) throw new Error(`expected lastByteLen < 3, got lastByteLen == ${lastByteLen}`)
		if (lastByteLen > 0) {
			inp = inp.slice(0,0-lastByteLen)
			var lastByte = inp.slice(-1)
			inp = inp.slice(0,-1)
		}
		inp = [...inp].map(function(a){return(alpha.indexOf(a)).toString(2).padStart(3,0)}).join("")
		inp += alpha.indexOf(lastByte).toString(2).slice(0,lastByteLen)
		inp = [...inp.match(new RegExp(".{8}","g"))]
		out = Buffer.alloc(inp.length)
		inp.forEach(function(n,idx){out[idx]=parseInt(n,2)})
		return out
	}
	var[lastByte,out] = encode(inp,"")
	return out + genLastByte(lastByte)
}

function encode(d, lastByte) {
	var bin = (lastByte||"")+Buffer.from(d).toString("hex").replaceAll(new RegExp("[0-9a-fA-F]","g"),function(a){return(h2b)[a.toLowerCase()]})
	var out = ""
	lastByte=bin.slice(Math.floor(bin.length/3)*3)
	bin = bin.slice(0,0-lastByte.length) // trims off last byte
	bin = bin.match(new RegExp("...","g"))
	bin.forEach(function(c){out+=alpha[parseInt(c,2)]})
	return [lastByte,out]
}

function genLastByte(lastByte) {
	if (lastByte == "") return ""
	return alpha[parseInt(lastByte.padEnd(3,0),2)]+alpha[alpha.length-1].repeat(lastByte.length)
}

function waitUntilPiped(idx) {
	return new Promise(function(a) {
		var int = setInterval(function() {
			if (!(chklist[idx].dest)) return
			clearInterval(int)
			a(chklist[idx].dest)
		}, 1)
	})
}

module.exports = Object.assign(baseh, {
	on(evt, f) {
		var{name}=f
		if (name!=`on${evt}`) return // ts caller aint node >:(
		var id = Math.random()
		chklist.push({id})
		for (var c of chklist) {
			if (!(c[evt])) {
				if(c.id!=id)chklist.pop()
				delete c.id
				c[evt]={f,once:!1}
				break
			}
		}
	},
	once(evt, f) {
		var{name}=f
		if (name!=`on${evt}`) return // ts caller aint node >:(
		var id = Math.random()
		chklist.push({id})
		for (var c of chklist) {
			if (!(c[evt])) {
				if(c.id!=id)chklist.pop()
				delete c.id
				c[evt]={f,once:!0}
				break
			}
		}
	},
	emit(evt, a) {
		if (evt!="pipe") return
		var me, myIdx
		for (var[idx,c]of Object.entries(chklist)) {
			if (!(c.piping)) {
				me=c
				myIdx=idx
				break
			}
		}
		me.piping = !0
		a.on("data", async function __baseh__onEnd(d) {
			var[lastByte,out] = encode(d,me.lastByte)
			me.lastByte=lastByte
			void((await waitUntilPiped(myIdx)).write(out))
		})
		a.on("end", async function __baseh__onEnd() {
			void((await waitUntilPiped(myIdx)).write(genLastByte(me.lastByte)))
		})
		for (var[k,v] of Object.entries(me)) {
			try{if(!(v.f))continue}catch(_){continue}
			a["on"+(v.once?"ce":"")](k,function(...b){return[delete me[v.once?k:("aKeyThatShouldMostDefinitelyBeUndefined__"+Math.random().toFixed(50))],((typeof(v.f)=="function")?v.f:Date).apply(a,b)][1]})
		}
	},
	write(...a) {}, // i prefer getting emitted the src object then slurping up data out rather than doing sth on these methods
	end() {},
	pipe(d) {
		for (var c of chklist) {
			if (!(c.dest)) {
				c.dest=d
				break
			}
		}
	},
	removeListener(evt,f){}
})

/*
	Line  36: dest.on('unpipe', onunpipe);
	Line  49: dest.end();
	Line  58: dest.removeListener('close', onclose);
	Line  59: dest.removeListener('finish', onfinish);
	Line  61: dest.removeListener('drain', ondrain);
	Line  63: dest.removeListener('error', onerror);
	Line  64: dest.removeListener('unpipe', onunpipe);
	Line 103: dest.on('drain', ondrain);
	Line 118: dest.destroy(error);
	Line 127: dest.removeListener('error', onerror);
	Line 134: dest.emit('error', er);
	Line 144: dest.removeListener('finish', onfinish);
	Line 147: dest.once('close', onclose);
	Line 150: dest.removeListener('close', onclose);
	Line 153: dest.once('finish', onfinish);
	Line 161: dest.emit('pipe', src);
*/