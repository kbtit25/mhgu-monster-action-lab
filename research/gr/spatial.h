static uint32_t spatial_ai;
static float expected_pos[3];
void forecast_position(uint32_t ai,float x,float y,float z){
 spatial_ai=ai;expected_pos[0]=x;expected_pos[1]=y;expected_pos[2]=z;
}
static uint32_t spatial_flags(void){
 if(!spatial_ai)return 0;
 for(unsigned i=0;i<3;i++){
   uint32_t addr=spatial_ai+0x1d0+4*i,slot=page_table[addr>>12];
   float value;
   if(!slot||slot>PAGE_COUNT_LIMIT)return 65536;
   memcpy(&value,&data[slot-1][addr&4095],4);
   if(!(__builtin_fabsf(value-expected_pos[i])<=.01f))return 65536;
 }
 return 0;
}
